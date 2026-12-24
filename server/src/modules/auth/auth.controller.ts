import bcrypt from "bcryptjs";
import { MongoServerError } from "mongodb";
import { AppContext } from "../../context/types";
import { ApiError } from "../../middleware/customErrors";
import { User, UserRegisterInput } from "./user.model";
import { revokeAllUserSessions } from "./auth-sessions";

/** Who Google or Apple says the user is. The email address is verified. */
export type ProviderIdentity = {
  provider: "google" | "apple";
  id: string;
  email: string;
  name: string;
};

export const providerIdField = { google: "googleId", apple: "appleId" } as const;

function isDuplicateKeyError(error: unknown) {
  if (error instanceof MongoServerError && error.code === 11000) {
    return true;
  }

  if (typeof error === "object" && error !== null) {
    const maybeError = error as { code?: unknown; message?: unknown };
    if (maybeError.code === 11000) {
      return true;
    }
    if (
      typeof maybeError.message === "string" &&
      maybeError.message.includes("E11000")
    ) {
      return true;
    }
  }

  return false;
}

export async function createUser(
  context: AppContext,
  input: UserRegisterInput,
): Promise<User> {
  try {
    const passwordHash = await bcrypt.hash(input.password, 10);

    const newUser: Omit<User, "_id"> = {
      email: input.email.trim().toLowerCase(),
      name: input.name,
      password: passwordHash,
      authProvider: "credentials",
      role: "user",
      isActive: true,
      securityEmailsEnabled: true,
      onboardingEmailsEnabled: true,
      onboardingStartedAt: new Date(),
      emailVerificationRequired: true,
      authVersion: 0,
      createdAt: new Date(),
    };

    const result = await context.users.insertOne(newUser as any);
    return { ...newUser, _id: result.insertedId };
  } catch (error: any) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, "This email already has an account. Please log in.");
    }
    throw error;
  }
}

export async function createProviderUser(
  context: AppContext,
  input: ProviderIdentity,
): Promise<User> {
  try {
    const newUser: Omit<User, "_id"> = {
      email: input.email.trim().toLowerCase(),
      name: input.name,
      authProvider: input.provider,
      role: "user",
      isActive: true,
      emailVerifiedAt: new Date(),
      securityEmailsEnabled: true,
      onboardingEmailsEnabled: true,
      onboardingStartedAt: new Date(),
      authVersion: 0,
      createdAt: new Date(),
      [providerIdField[input.provider]]: input.id,
    };
    const result = await context.users.insertOne(newUser as any);
    return { ...newUser, _id: result.insertedId };
  } catch (error: any) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, "User already exists");
    }
    throw error;
  }
}

/**
 * Links a Google or Apple identity to the account that already uses its email address.
 *
 * Anyone can register someone else's address with a password of their own. If
 * the address was never verified, that password (and any MFA) is untrusted: it is
 * removed and every session ended, so only the proven owner gets in.
 */
export async function linkProviderAccount(
  context: AppContext,
  account: User,
  identity: ProviderIdentity,
) {
  const ownershipProven = Boolean(account.emailVerifiedAt);
  const now = new Date();
  const linked = await context.users.findOneAndUpdate(
    { _id: account._id },
    {
      $set: {
        [providerIdField[identity.provider]]: identity.id,
        emailVerifiedAt: account.emailVerifiedAt ?? now,
        emailVerificationRequired: false,
        updatedAt: now,
        ...(account.name?.trim() ? {} : { name: identity.name }),
        ...(ownershipProven && (account.password || account.googleId || account.appleId)
          ? {}
          : { authProvider: identity.provider }),
      },
      ...(ownershipProven
        ? {}
        : {
            $unset: {
              password: "",
              passwordResetTokenHash: "",
              passwordResetExpiresAt: "",
              emailVerificationTokenHash: "",
              emailVerificationExpiresAt: "",
              mfaEnabled: "",
              mfaSecretEncrypted: "",
              mfaPendingSecretEncrypted: "",
              mfaRecoveryCodeHashes: "",
              mfaEnabledAt: "",
            },
            $inc: { authVersion: 1 },
          }),
    },
    { returnDocument: "after" },
  );
  if (!ownershipProven) {
    await revokeAllUserSessions(context, account._id.toString());
  }
  return linked;
}

export async function findUserByEmail(context: AppContext, email: string) {
  return context.users.findOne({ email: email.trim().toLowerCase() });
}
