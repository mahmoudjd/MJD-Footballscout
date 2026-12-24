import { createPublicKey, type JsonWebKeyInput } from "crypto";
import axios from "axios";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { ApiError } from "../../middleware/customErrors";

const APPLE = "https://appleid.apple.com";

const AppleTokenSchema = z.object({
  aud: z.string().min(1),
  sub: z.string().min(1),
  email: z.string().email().optional(),
  email_verified: z.union([z.boolean(), z.string()]).optional(),
});

/** Checks that Apple signed the identity token, for one of our own apps. */
export async function verifyAppleIdToken(idToken: string, clientIds: string[]) {
  const kid = jwt.decode(idToken, { complete: true })?.header.kid;
  if (!kid) throw new ApiError(401, "Invalid Apple token");
  // ponytail: one request per sign-in, like Google; cache the keys if Apple ever limits us.
  const { data } = await axios.get<{ keys: (JsonWebKeyInput["key"] & { kid: string })[] }>(`${APPLE}/auth/keys`, { timeout: 5000 });
  const key = data.keys.find((candidate) => candidate.kid === kid);
  if (!key) throw new ApiError(401, "Invalid Apple token");

  let payload: z.infer<typeof AppleTokenSchema>;
  try {
    payload = AppleTokenSchema.parse(
      jwt.verify(idToken, createPublicKey({ key, format: "jwk" }), {
        algorithms: ["RS256"],
        issuer: APPLE,
        audience: clientIds as [string, ...string[]],
      }),
    );
  } catch {
    throw new ApiError(401, "Invalid Apple token");
  }
  return {
    appleId: payload.sub,
    clientId: payload.aud,
    // Only a verified address may open the account that already uses it.
    email: String(payload.email_verified) === "true" ? payload.email?.toLowerCase() : undefined,
  };
}

/** The key from the Apple Developer portal. Without it people can sign in, but access cannot be revoked. */
function clientCredentials(clientId: string) {
  const { APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env;
  if (!APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return null;
  return {
    client_id: clientId,
    client_secret: jwt.sign({}, APPLE_PRIVATE_KEY.replace(/\\n/g, "\n"), {
      algorithm: "ES256",
      keyid: APPLE_KEY_ID,
      issuer: APPLE_TEAM_ID,
      subject: clientId,
      audience: APPLE,
      expiresIn: "5m",
    }),
  };
}

/** Exchanges the one-time code of a sign-in for the token that is needed to revoke access later. */
export async function requestAppleRefreshToken(code: string, clientId: string): Promise<string | undefined> {
  const credentials = clientCredentials(clientId);
  if (!credentials) return undefined;
  const { data } = await axios.post(
    `${APPLE}/auth/token`,
    new URLSearchParams({ ...credentials, code, grant_type: "authorization_code" }),
    { timeout: 5000 },
  );
  return data.refresh_token;
}

/** Removes this app from the user's Apple account. Apple asks for this when an account is deleted. */
export async function revokeAppleAccess(refreshToken: string, clientId: string) {
  const credentials = clientCredentials(clientId);
  if (!credentials) throw new Error("The Apple key is not configured");
  await axios.post(
    `${APPLE}/auth/revoke`,
    new URLSearchParams({ ...credentials, token: refreshToken, token_type_hint: "refresh_token" }),
    { timeout: 5000 },
  );
}
