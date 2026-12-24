import type { Request, Response, Router } from "express";
import { z } from "zod";
import { ObjectId } from "mongodb";
import logger from "../../logger/logger";
import { errorMessages } from "../../middleware/error-handler";
import type { AuthServices } from "./auth-services";
import { createOneTimeToken, hashOneTimeToken } from "./auth-tokens";
import { createUser, findUserByEmail } from "./auth.controller";
import {
  ResendVerificationInputSchema,
  UserRegisterInput,
  UserRegisterInputSchema,
  VerifyEmailInputSchema,
} from "./user.model";

/** Creating an account and verifying its email address. */
export function registerRegistrationRoutes(router: Router, services: AuthServices) {
  const {
    context,
    clientUrl,
    exposeDevLinks,
    emailService,
    loginRateLimiter,
    emailAbuseRateLimiter,
    registerRateLimiter,
    sendSecurityEmail,
  } = services;

  const issueEmailVerification = async (user: {
    _id: ObjectId;
    email: string;
  }) => {
    const verification = createOneTimeToken();
    await context.users.updateOne(
      { _id: user._id },
      {
        $set: {
          emailVerificationTokenHash: verification.hash,
          emailVerificationExpiresAt: new Date(
            Date.now() + 24 * 60 * 60 * 1000,
          ),
          updatedAt: new Date(),
        },
      },
    );
    const verificationUrl = `${clientUrl}/verify-email?token=${encodeURIComponent(verification.token)}`;
    await emailService.sendSignupVerification(user.email, verificationUrl);
    return verificationUrl;
  };

  router.post(
    "/register",
    registerRateLimiter,
    errorMessages({ failed: "Registration failed" }),
    async (req: Request, res: Response): Promise<any> => {
      const input: UserRegisterInput = UserRegisterInputSchema.parse(
        req.body,
      );
      const user = await createUser(context, input);
      let verificationUrl: string | undefined;
      try {
        verificationUrl = await issueEmailVerification(user);
      } catch (error) {
        logger.error("Failed to send registration verification email", error);
      }

      return res.status(201).json({
        message: "Account created. Check your email to verify your account.",
        verificationRequired: true,
        ...(exposeDevLinks ? { verificationUrl } : {}),
      });
    },
  );

  router.post(
    "/verify-email",
    loginRateLimiter,
    errorMessages({ invalid: "Invalid verification link", failed: "Email could not be verified" }),
    async (req: Request, res: Response): Promise<any> => {
      const { token } = VerifyEmailInputSchema.parse(req.body);
      const user = await context.users.findOneAndUpdate(
        {
          emailVerificationTokenHash: hashOneTimeToken(token),
          emailVerificationExpiresAt: { $gt: new Date() },
          isActive: { $ne: false },
        },
        {
          $set: {
            emailVerifiedAt: new Date(),
            emailVerificationRequired: false,
            updatedAt: new Date(),
          },
          $unset: {
            emailVerificationTokenHash: "",
            emailVerificationExpiresAt: "",
          },
        },
        { returnDocument: "after" },
      );
      if (!user)
        return res.status(400).json({
          error: "This verification link is invalid or has expired",
        });
      await sendSecurityEmail(
        user,
        "email verified",
        () => emailService.sendEmailVerified(user.email),
      );
      return res.status(200).json({
        message: "Email verified successfully. You can now sign in.",
      });
    },
  );

  router.post(
    "/resend-verification",
    emailAbuseRateLimiter,
    async (req: Request, res: Response): Promise<any> => {
      const genericResponse = {
        message:
          "If an unverified account exists, a new verification email has been sent.",
      };
      try {
        const { email } = ResendVerificationInputSchema.parse(req.body);
        const user = await findUserByEmail(context, email);
        if (
          user &&
          user.isActive !== false &&
          user.emailVerificationRequired === true &&
          !user.emailVerifiedAt
        ) {
          const verificationUrl = await issueEmailVerification(user);
          return res.status(200).json({
            ...genericResponse,
            ...(exposeDevLinks ? { verificationUrl } : {}),
          });
        }
        return res.status(200).json(genericResponse);
      } catch (error) {
        if (!(error instanceof z.ZodError))
          logger.error("Resend verification failed", error);
        return res.status(200).json(genericResponse);
      }
    },
  );
}
