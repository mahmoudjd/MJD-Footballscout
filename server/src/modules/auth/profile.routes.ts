import type { Request, Response, Router } from "express";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import logger from "../../logger/logger";
import { errorMessages, firstIssue } from "../../middleware/error-handler";
import type { AuthenticatedRequest } from "../../shared/auth";
import { revokeAppleAccess } from "./apple-token";
import type { AuthServices } from "./auth-services";
import { revokeAllUserSessions } from "./auth-sessions";
import { decryptMfaSecret } from "./mfa";
import {
  DeleteAccountInputSchema,
  NotificationPreferencesInputSchema,
  UpdateProfileInputSchema,
} from "./user.model";

/** The signed-in user's own account. */
export function registerProfileRoutes(router: Router, services: AuthServices) {
  const {
    context,
    emailService,
    activeAuthMiddleware,
    accountActionRateLimiter,
    sendSecurityEmail,
  } = services;

  router.get(
    "/me",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId)) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const user = await context.users.findOne({ _id: new ObjectId(userId) });
      if (!user) return res.status(404).json({ error: "Profile not found" });

      return res.status(200).json({
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role || "user",
        authProvider:
          user.authProvider || (user.password ? "credentials" : "google"),
        isActive: user.isActive !== false,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        emailVerified:
          Boolean(user.emailVerifiedAt) ||
          user.emailVerificationRequired !== true,
        securityEmailsEnabled: user.securityEmailsEnabled !== false,
        onboardingEmailsEnabled: user.onboardingEmailsEnabled !== false,
        mfaEnabled: user.mfaEnabled === true,
      });
    },
  );

  router.patch(
    "/me",
    activeAuthMiddleware,
    errorMessages({ invalid: firstIssue, failed: "Profile could not be updated" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const { name } = UpdateProfileInputSchema.parse(req.body);
      const user = await context.users.findOneAndUpdate(
        { _id: new ObjectId(userId), isActive: { $ne: false } },
        { $set: { name, updatedAt: new Date() } },
        { returnDocument: "after" },
      );
      if (!user) return res.status(404).json({ error: "Profile not found" });
      return res.status(200).json({
        name: user.name,
        email: user.email,
        updatedAt: user.updatedAt,
      });
    },
  );

  router.patch(
    "/notification-preferences",
    activeAuthMiddleware,
    errorMessages({ invalid: "Invalid notification preferences", failed: "Notification preferences could not be updated" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const preferences =
        NotificationPreferencesInputSchema.parse(req.body);
      const updates: Record<string, boolean | Date> = { updatedAt: new Date() };
      if (preferences.securityEmailsEnabled !== undefined)
        updates.securityEmailsEnabled = preferences.securityEmailsEnabled;
      if (preferences.onboardingEmailsEnabled !== undefined)
        updates.onboardingEmailsEnabled = preferences.onboardingEmailsEnabled;
      await context.users.updateOne(
        { _id: new ObjectId(userId), isActive: { $ne: false } },
        { $set: updates },
      );
      return res.status(200).json({
        ...preferences,
        message: "Email preferences updated.",
      });
    },
  );

  router.delete(
    "/me",
    activeAuthMiddleware,
    accountActionRateLimiter,
    errorMessages({ invalid: firstIssue, failed: "Account could not be deleted" }),
    async (req: Request, res: Response): Promise<any> => {
      const userId = (req as AuthenticatedRequest).user?.userId;
      if (!userId || !ObjectId.isValid(userId))
        return res.status(401).json({ error: "Unauthorized" });
      const { password } = DeleteAccountInputSchema.parse(
        req.body || {},
      );
      const user = await context.users.findOne({
        _id: new ObjectId(userId),
        isActive: { $ne: false },
      });
      if (!user) return res.status(404).json({ error: "Profile not found" });
      if (
        user.password &&
        (!password || !(await bcrypt.compare(password, user.password)))
      ) {
        return res.status(400).json({
          error: "Enter your current password to delete the account",
        });
      }

      // The account goes last: if a step fails, the user can still sign in and try again.
      await Promise.all([
        context.watchlists.deleteMany({ userId }),
        context.shadowTeams.deleteMany({ userId }),
        context.scoutingReports.deleteMany({ userId }),
        context.recruitmentCandidates.deleteMany({ userId }),
        context.recruitmentWorkspaces.deleteMany({ userId }),
        revokeAllUserSessions(context, userId),
      ]);
      await context.users.deleteOne({ _id: user._id });
      if (user.appleRefreshTokenEncrypted && user.appleClientId) {
        try {
          await revokeAppleAccess(decryptMfaSecret(user.appleRefreshTokenEncrypted), user.appleClientId);
        } catch (error) {
          // The data is gone either way. The user can still remove the app in the Apple account settings.
          logger.error(`Failed to revoke Apple access: ${(error as Error).message}`);
        }
      }
      await sendSecurityEmail(user, "account deleted", () =>
        emailService.sendAccountDeleted(user.email),
      );
      return res
        .status(200)
        .json({ message: "Account deleted successfully" });
    },
  );
}
