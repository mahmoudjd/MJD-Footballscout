import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import type { AppContext } from "../../context/types";
import logger from "../../logger/logger";
import { createActiveAuthMiddleware } from "../../middleware/auth-middleware";
import { createRateLimiter, getClientIp } from "../../middleware/rate-limit";
import type { AuthenticatedRequest } from "../../shared/auth";
import { createEmailService } from "../notifications/email.service";
import { decryptMfaSecret, verifyTotp } from "./mfa";

/**
 * Everything several auth route files need. Create it once per router: the routes
 * must share these rate limiters, or each file would grant attackers a new budget.
 */
export function createAuthServices(context: AppContext) {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in environment");
  }

  const activeAuthMiddleware = createActiveAuthMiddleware(context);

  // Brute-force / abuse protection on unauthenticated auth endpoints.
  // Credential + TOTP guessing goes through /login; the reset/verification
  // routes are limited to curb email bombing.
  const loginRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
  // Per target account, so rotating IPs can't brute-force one password.
  // 20 = 10 attempts × 2 calls (the web login probes /login before the real sign-in).
  const loginAccountRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyGenerator: (req) =>
      typeof req.body?.email === "string"
        ? `email:${req.body.email.trim().toLowerCase()}`
        : `ip:${getClientIp(req)}`,
  });
  const emailAbuseRateLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 });
  const registerRateLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 });
  // Password/TOTP-checking account actions: caps guessing with a stolen access token.
  const accountActionRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyGenerator: (req) =>
      `user:${(req as AuthenticatedRequest).user?.userId ?? getClientIp(req)}`,
  });

  const emailService = createEmailService(context.config.env);
  // Allowlist, so a missing or unexpected NODE_ENV never hands out live links.
  const exposeDevLinks = ["development", "local"].includes(context.config.env);
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:3002").replace(
    /\/$/,
    "",
  );

  const sendSecurityEmail = async (
    user: { email: string; securityEmailsEnabled?: boolean },
    description: string,
    deliver: () => Promise<boolean>,
  ) => {
    if (user.securityEmailsEnabled !== false) {
      try {
        await deliver();
      } catch (error) {
        logger.error(
          `Failed to send security notification: ${description}`,
          error,
        );
      }
    }
  };

  const verifyMfaCode = async (
    user: {
      _id: ObjectId;
      mfaSecretEncrypted?: string;
      mfaRecoveryCodeHashes?: string[];
    },
    code: string,
  ) => {
    if (!user.mfaSecretEncrypted) return false;
    if (verifyTotp(decryptMfaSecret(user.mfaSecretEncrypted), code))
      return true;
    const normalizedRecoveryCode = code.trim().toUpperCase();
    for (const hash of user.mfaRecoveryCodeHashes || []) {
      if (await bcrypt.compare(normalizedRecoveryCode, hash)) {
        // Only the request that removes the code may use it: parallel ones find it gone.
        const { modifiedCount } = await context.users.updateOne(
          { _id: user._id, mfaRecoveryCodeHashes: hash },
          { $pull: { mfaRecoveryCodeHashes: hash } },
        );
        return modifiedCount === 1;
      }
    }
    return false;
  };

  return {
    context,
    JWT_SECRET,
    clientUrl,
    exposeDevLinks,
    emailService,
    activeAuthMiddleware,
    loginRateLimiter,
    loginAccountRateLimiter,
    emailAbuseRateLimiter,
    registerRateLimiter,
    accountActionRateLimiter,
    sendSecurityEmail,
    verifyMfaCode,
  };
}

export type AuthServices = ReturnType<typeof createAuthServices>;
