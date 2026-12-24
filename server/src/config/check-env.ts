import { encryptMfaSecret } from "../modules/auth/mfa";

const WHOLE_NUMBERS = [
  "PORT",
  "TRUST_PROXY_HOPS",
  "PLAYERS_AUTO_UPDATE_INTERVAL_HOURS",
  "UPDATE_ALL_PLAYERS_CONCURRENCY",
];

function isOrigin(value: string) {
  return URL.canParse(value) && new URL(value).origin === value;
}

function isMfaKeyUsable() {
  try {
    encryptMfaSecret("test");
    return true;
  } catch {
    return false;
  }
}

/**
 * Throws if the server cannot run at all. Returns a warning for every setting
 * that would only fail later. Never put a value in a message: it ends up in the log.
 */
export function checkEnv(): string[] {
  const env = process.env;
  const missing = ["MONGOURI", "JWT_SECRET"].filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`Missing environment variables: ${missing.join(", ")}`);

  const warnings: string[] = [];
  const warnIf = (problem: boolean, message: string) => {
    if (problem) warnings.push(message);
  };

  // Wrong values are reported everywhere.
  warnIf(!env.NODE_ENV, "NODE_ENV is not set: the API accepts browser requests from every website");
  warnIf(env.JWT_SECRET!.length < 32, "JWT_SECRET is shorter than 32 characters and may be guessed");
  warnIf(
    Boolean(env.CLIENT_URL) && !isOrigin(env.CLIENT_URL!),
    "CLIENT_URL must look like https://example.com, without a path or a slash at the end: browsers are blocked otherwise",
  );
  warnIf(
    Boolean(env.MFA_ENCRYPTION_KEY) && !isMfaKeyUsable(),
    "MFA_ENCRYPTION_KEY is invalid: MFA does not work. Generate one with: openssl rand -base64 32",
  );
  for (const name of WHOLE_NUMBERS)
    warnIf(env[name] !== undefined && !/^\d+$/.test(env[name]), `${name} is not a whole number`);

  // Locally it is fine to leave features switched off.
  if ((env.NODE_ENV ?? "production") !== "production") return warnings;
  warnIf(!env.CLIENT_URL, "CLIENT_URL is not set: the web app is blocked and links in emails are wrong");
  warnIf(!env.GOOGLE_CLIENT_ID, "GOOGLE_CLIENT_ID is not set: Google login is off");
  warnIf(!env.APPLE_CLIENT_ID, "APPLE_CLIENT_ID is not set: Apple login is off");
  warnIf(
    Boolean(env.APPLE_CLIENT_ID) && !(env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY),
    "APPLE_PRIVATE_KEY, APPLE_KEY_ID or APPLE_TEAM_ID is not set: deleting an account does not revoke its Apple access",
  );
  warnIf(
    !env.RESEND_API_KEY || !(env.EMAIL_FROM || env.PASSWORD_RESET_FROM_EMAIL),
    "RESEND_API_KEY or EMAIL_FROM is not set: no emails are sent, so new users cannot verify their account",
  );
  warnIf(!env.MFA_ENCRYPTION_KEY, "MFA_ENCRYPTION_KEY is not set: MFA does not work");
  warnIf(
    !env.PROXY_SHARED_SECRET,
    "PROXY_SHARED_SECRET is not set: everyone who signs in on the web app shares one rate limit",
  );
  return warnings;
}
