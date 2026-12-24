import type { Request, Response, Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import logger from "../../logger/logger";
import { errorMessages } from "../../middleware/error-handler";
import type { UserRole } from "../../shared/auth";
import type { AuthServices } from "./auth-services";
import { createAuthSession, revokeAuthSession, rotateAuthSession } from "./auth-sessions";
import { requestAppleRefreshToken, verifyAppleIdToken } from "./apple-token";
import {
  createProviderUser,
  findUserByEmail,
  linkProviderAccount,
  providerIdField,
  type ProviderIdentity,
} from "./auth.controller";
import { verifyGoogleIdToken } from "./google-token";
import { registerSuccessfulLogin } from "./login-context";
import { encryptMfaSecret } from "./mfa";
import {
  AppleLoginInputSchema,
  type User,
  UserGoogleLoginInput,
  UserGoogleLoginInputSchema,
  UserLoginInput,
  UserLoginInputSchema,
} from "./user.model";

/** Signing in and out, and keeping a session alive. */
export function registerSessionRoutes(router: Router, services: AuthServices) {
  const {
    context,
    JWT_SECRET,
    clientUrl,
    emailService,
    loginRateLimiter,
    loginAccountRateLimiter,
    verifyMfaCode,
  } = services;

  const clientIds = (value = "") => value.split(",").map((item) => item.trim()).filter(Boolean);
  const GOOGLE_CLIENT_IDS = clientIds(process.env.GOOGLE_CLIENT_ID);
  const APPLE_CLIENT_IDS = clientIds(process.env.APPLE_CLIENT_ID);

  const signTokens = (
    user: { _id: ObjectId; email: string; role?: UserRole; authVersion?: number },
    sessionId: string,
  ) => {
    const claims = {
      userId: user._id.toString(),
      role: user.role || "user",
      authVersion: user.authVersion ?? 0,
    };
    return {
      accessToken: jwt.sign(
        { ...claims, email: user.email, tokenType: "access" },
        JWT_SECRET,
        { expiresIn: "1h" },
      ),
      refreshToken: jwt.sign(
        { ...claims, tokenType: "refresh", sid: sessionId },
        JWT_SECRET,
        { expiresIn: "7d" },
      ),
    };
  };

  const startSession = async (user: Parameters<typeof signTokens>[0], req: Request) => {
    const { sessionId } = await createAuthSession(
      context,
      user._id.toString(),
      req.get("user-agent")?.slice(0, 200),
    );
    return signTokens(user, sessionId);
  };

  const recordLoginContext = async (user: Parameters<typeof registerSuccessfulLogin>[1], req: Request) => {
    try {
      await registerSuccessfulLogin(context, user, req, (details) =>
        emailService.sendNewDeviceLogin(user.email, {
          ...details,
          securityUrl: `${clientUrl}/profile?tab=security`,
        }),
      );
    } catch (error) {
      logger.error("Failed to record successful login context", error);
    }
  };

  /** Signs in with a verified Google or Apple identity, and links or creates the account if needed. */
  const signInWithProvider = async (
    req: Request,
    res: Response,
    identity: Omit<ProviderIdentity, "email"> & { email?: string },
    changes: Partial<User> = {},
  ) => {
    const { provider, id, email } = identity;
    const idField = providerIdField[provider];
    const label = provider === "google" ? "Google" : "Apple";
    let user = await context.users.findOne({ [idField]: id });
    if (!user) {
      if (!email) {
        return res.status(400).json({ error: `${label} did not share a verified email address.` });
      }
      const userByEmail = await context.users.findOne({ email });
      if (userByEmail?.isActive === false) {
        return res.status(403).json({ error: "This account is deactivated" });
      }
      if (userByEmail?.[idField]) {
        return res.status(409).json({
          error: `This email is already linked to another ${label} account.`,
        });
      }
      user = userByEmail
        ? await linkProviderAccount(context, userByEmail, { ...identity, email })
        : await createProviderUser(context, { ...identity, email });
    }

    if (user?.isActive === false) {
      return res.status(403).json({ error: "This account is deactivated" });
    }
    if (!user) {
      return res.status(500).json({ error: `Unable to complete ${label} login` });
    }
    if (Object.keys(changes).length > 0) {
      await context.users.updateOne({ _id: user._id }, { $set: changes });
    }

    const tokens = await startSession(user, req);
    await recordLoginContext(user, req);
    return res.status(200).json({
      ...tokens,
      name: user.name,
      email: user.email,
      id: user._id,
      role: user.role || "user",
    });
  };

  router.post("/login", loginRateLimiter, loginAccountRateLimiter, errorMessages({ failed: "Login failed" }), async (req: Request, res: Response): Promise<any> => {
    const input: UserLoginInput = UserLoginInputSchema.parse(req.body);
    const user = await findUserByEmail(context, input.email);

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.isActive === false) {
      return res.status(403).json({ error: "This account is deactivated" });
    }

    if (!user.password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(input.password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.emailVerificationRequired === true && !user.emailVerifiedAt) {
      return res.status(403).json({
        error: "Verify your email before signing in",
        code: "EMAIL_NOT_VERIFIED",
      });
    }

    if (user.mfaEnabled) {
      if (!input.mfaCode || !input.mfaChallengeToken) {
        const mfaChallengeToken = jwt.sign(
          {
            userId: user._id.toString(),
            tokenType: "mfa",
            authVersion: user.authVersion ?? 0,
          },
          JWT_SECRET,
          { expiresIn: "5m" },
        );
        return res.status(202).json({ mfaRequired: true, mfaChallengeToken });
      }
      try {
        const challenge = jwt.verify(input.mfaChallengeToken, JWT_SECRET, {
          algorithms: ["HS256"],
        }) as {
          userId?: string;
          tokenType?: string;
          authVersion?: number;
        };
        if (
          challenge.tokenType !== "mfa" ||
          challenge.userId !== user._id.toString() ||
          (challenge.authVersion ?? 0) !== (user.authVersion ?? 0)
        ) {
          return res.status(401).json({
            error: "MFA challenge is invalid or expired",
            code: "MFA_CHALLENGE_INVALID",
          });
        }
      } catch {
        return res.status(401).json({
          error: "MFA challenge is invalid or expired",
          code: "MFA_CHALLENGE_INVALID",
        });
      }
      if (!(await verifyMfaCode(user, input.mfaCode))) {
        return res.status(401).json({
          error: "The authentication code is invalid",
          code: "MFA_CODE_INVALID",
        });
      }
    }

    // Probe = the web client's pre-flight MFA check. Credentials (and MFA, if
    // supplied) are validated above; return here without issuing tokens, a
    // session, a login-context record or a security email. The real sign-in
    // that follows is the single source of those side effects, so a non-MFA
    // login no longer fires them twice.
    if (input.probe === true) {
      return res.status(200).json({ mfaRequired: false });
    }

    const tokens = await startSession(user, req);
    await recordLoginContext(user, req);

    return res.status(200).json({
      ...tokens,
      name: user.name,
      email: user.email,
      id: user._id,
      role: user.role || "user",
    });
  });

  router.post(
    "/google-login",
    loginRateLimiter,
    errorMessages({ failed: "Google login failed" }),
    async (req: Request, res: Response): Promise<any> => {
      if (GOOGLE_CLIENT_IDS.length === 0) {
        logger.error(
          "GOOGLE_CLIENT_ID is missing. Google login is disabled.",
        );
        return res
          .status(503)
          .json({ error: "Google login is not configured" });
      }

      const input: UserGoogleLoginInput = UserGoogleLoginInputSchema.parse(
        req.body,
      );
      const { googleId, ...profile } = await verifyGoogleIdToken(input.idToken, GOOGLE_CLIENT_IDS);
      return signInWithProvider(req, res, { provider: "google", id: googleId, ...profile });
    },
  );

  router.post(
    "/apple-login",
    loginRateLimiter,
    errorMessages({ failed: "Apple login failed" }),
    async (req: Request, res: Response): Promise<any> => {
      if (APPLE_CLIENT_IDS.length === 0) {
        logger.error("APPLE_CLIENT_ID is missing. Apple login is disabled.");
        return res.status(503).json({ error: "Apple login is not configured" });
      }

      const input = AppleLoginInputSchema.parse(req.body);
      const { appleId, clientId, email } = await verifyAppleIdToken(input.idToken, APPLE_CLIENT_IDS);
      // Best effort: without this token, only the automatic revocation on deletion is missing.
      let revocation = {};
      if (input.authorizationCode) {
        try {
          const refreshToken = await requestAppleRefreshToken(input.authorizationCode, clientId);
          if (refreshToken)
            revocation = {
              appleRefreshTokenEncrypted: encryptMfaSecret(refreshToken),
              appleClientId: clientId,
            };
        } catch (error) {
          logger.error(`Failed to get an Apple refresh token: ${(error as Error).message}`);
        }
      }
      return signInWithProvider(
        req,
        res,
        { provider: "apple", id: appleId, email, name: input.name || "Scout" },
        revocation,
      );
    },
  );

  // Idempotent: an invalid or already revoked token has nothing left to revoke.
  // Access tokens are stateless and simply run out (max. 1h).
  router.post("/logout", errorMessages({ failed: "Logout failed" }), async (req: Request, res: Response): Promise<any> => {
    const refreshToken = req.body?.refreshToken;
    if (typeof refreshToken !== "string" || !refreshToken) {
      return res.status(400).json({ error: "Refresh token required" });
    }

    let payload: { userId?: string; tokenType?: string; sid?: string };
    try {
      payload = jwt.verify(refreshToken, JWT_SECRET, {
        algorithms: ["HS256"],
      }) as typeof payload;
    } catch {
      return res.status(204).send();
    }

    if (payload.tokenType === "refresh" && payload.userId && payload.sid) {
      await revokeAuthSession(context, payload.userId, payload.sid);
    }
    return res.status(204).send();
  });

  router.post("/refresh", async (req: Request, res: Response): Promise<any> => {
    const refreshToken = req.body?.refreshToken;
    if (!refreshToken) {
      return res.status(400).json({ error: "Refresh token required" });
    }

    let payload: {
      userId?: string;
      tokenType?: string;
      authVersion?: number;
      sid?: string;
    };
    try {
      payload = jwt.verify(refreshToken, JWT_SECRET, {
        algorithms: ["HS256"],
      }) as typeof payload;
    } catch {
      return res
        .status(401)
        .json({ error: "Invalid or expired refresh token" });
    }

    // Clients sign out on 401. Unexpected errors below must therefore stay 500.
    if (!payload.userId || payload.tokenType !== "refresh") {
      return res.status(401).json({ error: "Invalid token payload" });
    }
    if (!ObjectId.isValid(payload.userId)) {
      return res.status(401).json({ error: "Invalid token payload" });
    }
    if (!payload.sid) {
      // Pre-rotation token without a server-side session — force re-login.
      return res.status(401).json({ error: "Session is no longer valid" });
    }

    const user = await context.users.findOne({
      _id: new ObjectId(payload.userId),
    });
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    if (
      user.isActive === false ||
      (payload.authVersion ?? 0) !== (user.authVersion ?? 0)
    ) {
      return res.status(401).json({ error: "Session is no longer valid" });
    }

    const rotated = await rotateAuthSession(
      context,
      payload.userId,
      payload.sid,
      req.get("user-agent")?.slice(0, 200),
    );
    if (!rotated) {
      // Session already rotated (token reuse) or revoked.
      return res.status(401).json({ error: "Session is no longer valid" });
    }

    logger.info("[REFRESH TOKEN] Refresh token", user.email);

    return res.status(200).json({
      ...signTokens(user, rotated.sessionId),
      role: user.role || "user",
    });
  });
}
