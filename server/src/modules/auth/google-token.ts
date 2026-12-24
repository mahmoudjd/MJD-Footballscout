import axios from "axios";
import { z } from "zod";
import { ApiError } from "../../middleware/customErrors";

const GoogleTokenInfoSchema = z.object({
  aud: z.string().min(1),
  sub: z.string().min(1),
  email: z.string().email(),
  email_verified: z.union([z.boolean(), z.string()]),
  name: z.string().optional(),
});

/** Asks Google whether the ID token is genuine and was issued for one of our own clients. */
export async function verifyGoogleIdToken(idToken: string, clientIds: string[]) {
  const response = await axios
    .get("https://oauth2.googleapis.com/tokeninfo", {
      params: { id_token: idToken },
      timeout: 5000,
    })
    .catch(() => {
      throw new ApiError(401, "Invalid Google token");
    });
  const payload = GoogleTokenInfoSchema.parse(response.data);
  if (payload.email_verified !== true && payload.email_verified !== "true") {
    throw new ApiError(401, "Google token email is not verified");
  }
  // Fail closed: a token issued for any other OAuth client must never log in here.
  if (!clientIds.includes(payload.aud)) {
    throw new ApiError(401, "Google token audience mismatch");
  }
  return {
    email: payload.email.toLowerCase(),
    name: payload.name?.trim() || payload.email.split("@")[0],
    googleId: payload.sub,
  };
}
