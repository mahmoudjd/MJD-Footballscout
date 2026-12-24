import type { Request, Response, Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ObjectId } from "mongodb";
import logger from "../../logger/logger";
import { errorMessages, firstIssue } from "../../middleware/error-handler";
import type { AuthenticatedRequest } from "../../shared/auth";
import type { AuthServices } from "./auth-services";
import { revokeAllUserSessions } from "./auth-sessions";
import { createOneTimeToken, hashOneTimeToken } from "./auth-tokens";
import { findUserByEmail } from "./auth.controller";
import {
  ChangePasswordInputSchema,
  ForgotPasswordInputSchema,
  ResetPasswordInputSchema,
} from "./user.model";

/** Resetting a forgotten password and changing the current one. */
export function registerPasswordRoutes(router: Router, services: AuthServices) {
  const {
    context,
    clientUrl,
    exposeDevLinks,
    emailService,
    activeAuthMiddleware,
    loginRateLimiter,
    emailAbuseRateLimiter,
    accountActionRateLimiter,
    sendSecurityEmail,
  } = services;

  const passwordResetResponse = {
    message:
      "If an active account exists for this email, a password reset link has been sent.",
  };

  router.post(
    "/forgot-password",
    emailAbuseRateLimiter,
    async (req: Request, res: Response): Promise<any> => {
      try {
        const { email } = ForgotPasswordInputSchema.parse(req.body);
        const user = await findUserByEmail(context, email);
        if (!user || user.isActive === false || !user.password) {
          return res.status(200).json(passwordResetResponse);
        }

        const reset = createOneTimeToken();
        const passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await context.users.updateOne(
          { _id: user._id },
          {
            $set: {
              passwordResetTokenHash: reset.hash,
              passwordResetExpiresAt,
              updatedAt: new Date(),
            },
          },
        );

        const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(reset.token)}`;
        try {
          await emailService.sendPasswordResetRequest(email, resetUrl);
        } catch (error) {
          logger.error("Failed to send password reset email", error);
        }

        return res.status(200).json({
          ...passwordResetResponse,
          ...(exposeDevLinks ? { resetUrl } : {}),
        });
      } catch (err) {
        if (err instanceof z.ZodError) {
          return res.status(400).json({
            error: "Enter a valid email address",
            details: err.issues,
          });
        }
        logger.error("Forgot password failed", err);
        return res.status(200).json(passwordResetResponse);
      }
    },
  );

  router.post(
    "/reset-password",
    loginRateLimiter,
    errorMessages({ invalid: firstIssue, failed: "Password could not be reset" }),
    async (req: Request, res: Response): Promise<any> => {
      const { token, newPassword } = ResetPasswordInputSchema.parse(req.body);
      const passwordResetTokenHash = hashOneTimeToken(token);
      const user = await context.users.findOne({
        passwordResetTokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
        isActive: { $ne: false },
      });
      if (!user) {
        return res
          .status(400)
          .json({ error: "This reset link is invalid or has expired" });
      }

      const password = await bcrypt.hash(newPassword, 10);
      await context.users.updateOne(
        { _id: user._id },
        {
          $set: {
            password,
            passwordChangedAt: new Date(),
            updatedAt: new Date(),
          },
          $unset: { passwordResetTokenHash: "", passwordResetExpiresAt: "" },
          $inc: { authVersion: 1 },
        },
      );
      await revokeAllUserSessions(context, user._id.toString());
      await sendSecurityEmail(
        user,
        "password reset",
        () => emailService.sendPasswordResetComplete(user.email),
      );
      return res.status(200).json({
        message: "Password reset successfully. You can now sign in.",
      });
    },
  );

  router.post(
    "/change-password",
    activeAuthMiddleware,
    accountActionRateLimiter,
    errorMessages({ invalid: firstIssue, failed: "Password could not be changed" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const { currentPassword, newPassword } =
        ChangePasswordInputSchema.parse(req.body);
      const user = await context.users.findOne({
        _id: new ObjectId(userId),
        isActive: { $ne: false },
      });
      if (!user?.password) {
        return res.status(400).json({
          error: "Password changes are unavailable for this sign-in method",
        });
      }
      if (!(await bcrypt.compare(currentPassword, user.password))) {
        return res
          .status(400)
          .json({ error: "Current password is incorrect" });
      }
      if (await bcrypt.compare(newPassword, user.password)) {
        return res.status(400).json({
          error: "New password must be different from the current password",
        });
      }

      const password = await bcrypt.hash(newPassword, 10);
      await context.users.updateOne(
        { _id: user._id },
        {
          $set: {
            password,
            passwordChangedAt: new Date(),
            updatedAt: new Date(),
          },
          $unset: { passwordResetTokenHash: "", passwordResetExpiresAt: "" },
          $inc: { authVersion: 1 },
        },
      );
      await revokeAllUserSessions(context, user._id.toString());
      await sendSecurityEmail(
        user,
        "password changed",
        () => emailService.sendPasswordChanged(user.email),
      );
      return res.status(200).json({
        message: "Password changed successfully. Please sign in again.",
      });
    },
  );
}
