import type { Request, Response, Router } from "express";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import logger from "../../logger/logger";
import { errorMessages } from "../../middleware/error-handler";
import type { AuthenticatedRequest } from "../../shared/auth";
import type { AuthServices } from "./auth-services";
import {
  createMfaSecret,
  createOtpAuthUrl,
  createRecoveryCodes,
  decryptMfaSecret,
  encryptMfaSecret,
  verifyTotp,
} from "./mfa";
import { MfaCodeInputSchema, MfaDisableInputSchema, MfaSetupInputSchema } from "./user.model";

/** Setting up and switching off the second factor. */
export function registerMfaRoutes(router: Router, services: AuthServices) {
  const {
    context,
    emailService,
    activeAuthMiddleware,
    accountActionRateLimiter,
    sendSecurityEmail,
    verifyMfaCode,
  } = services;

  router.post(
    "/mfa/setup",
    activeAuthMiddleware,
    accountActionRateLimiter,
    errorMessages({ invalid: "Enter your current password", failed: "MFA setup failed" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const user = await context.users.findOne({
        _id: new ObjectId(userId),
        isActive: { $ne: false },
      });
      if (!user) return res.status(404).json({ error: "Profile not found" });
      if (user.mfaEnabled)
        return res.status(409).json({ error: "MFA is already enabled" });
      if (!user.password) {
        return res.status(400).json({
          error: "MFA is managed by your external sign-in provider",
        });
      }
      const { password } = MfaSetupInputSchema.parse(req.body);
      if (!(await bcrypt.compare(password, user.password))) {
        return res
          .status(400)
          .json({ error: "Enter your current password to set up MFA" });
      }
      const secret = createMfaSecret();
      let mfaPendingSecretEncrypted: string;
      try {
        mfaPendingSecretEncrypted = encryptMfaSecret(secret);
      } catch (error) {
        logger.error("MFA encryption is not configured", error);
        return res
          .status(503)
          .json({ error: "MFA is not configured on the server" });
      }
      await context.users.updateOne(
        { _id: user._id },
        {
          $set: {
            mfaPendingSecretEncrypted,
            updatedAt: new Date(),
          },
        },
      );
      return res
        .status(200)
        .json({ secret, otpAuthUrl: createOtpAuthUrl(user.email, secret) });
    },
  );

  router.post(
    "/mfa/enable",
    activeAuthMiddleware,
    accountActionRateLimiter,
    errorMessages({ invalid: "Enter a valid authentication code", failed: "MFA could not be enabled" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const { code } = MfaCodeInputSchema.parse(req.body);
      const user = await context.users.findOne({
        _id: new ObjectId(userId),
        isActive: { $ne: false },
      });
      if (!user?.mfaPendingSecretEncrypted)
        return res.status(400).json({ error: "Start MFA setup first" });
      const encryptedSecret = user.mfaPendingSecretEncrypted;
      if (!verifyTotp(decryptMfaSecret(encryptedSecret), code)) {
        return res
          .status(400)
          .json({ error: "The authentication code is invalid" });
      }
      const recoveryCodes = createRecoveryCodes();
      const recoveryCodeHashes = await Promise.all(
        recoveryCodes.map((recoveryCode) => bcrypt.hash(recoveryCode, 10)),
      );
      await context.users.updateOne(
        { _id: user._id },
        {
          $set: {
            mfaEnabled: true,
            mfaSecretEncrypted: encryptedSecret,
            mfaRecoveryCodeHashes: recoveryCodeHashes,
            mfaEnabledAt: new Date(),
            updatedAt: new Date(),
          },
          $unset: { mfaPendingSecretEncrypted: "" },
        },
      );
      await sendSecurityEmail(
        user,
        "MFA enabled",
        () => emailService.sendMfaEnabled(user.email),
      );
      return res
        .status(200)
        .json({ message: "MFA enabled successfully.", recoveryCodes });
    },
  );

  router.post(
    "/mfa/disable",
    activeAuthMiddleware,
    accountActionRateLimiter,
    errorMessages({ invalid: "Enter valid security details", failed: "MFA could not be disabled" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const { code, password } = MfaDisableInputSchema.parse(req.body);
      const user = await context.users.findOne({
        _id: new ObjectId(userId),
        isActive: { $ne: false },
      });
      if (!user?.mfaEnabled)
        return res.status(400).json({ error: "MFA is not enabled" });
      if (
        user.password &&
        (!password || !(await bcrypt.compare(password, user.password)))
      ) {
        return res
          .status(400)
          .json({ error: "Current password is incorrect" });
      }
      if (!(await verifyMfaCode(user, code)))
        return res
          .status(400)
          .json({ error: "The authentication code is invalid" });
      await context.users.updateOne(
        { _id: user._id },
        {
          $set: { mfaEnabled: false, updatedAt: new Date() },
          $unset: {
            mfaSecretEncrypted: "",
            mfaPendingSecretEncrypted: "",
            mfaRecoveryCodeHashes: "",
            mfaEnabledAt: "",
          },
        },
      );
      await sendSecurityEmail(
        user,
        "MFA disabled",
        () => emailService.sendMfaDisabled(user.email),
      );
      return res.status(200).json({ message: "MFA disabled successfully." });
    },
  );
}
