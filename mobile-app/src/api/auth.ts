import { requestJson } from "@/src/api/client";
import type { AuthResponse, LoginInput, MfaChallengeResponse } from "@/src/data/Types";

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
  role: "admin" | "user";
};

export async function loginUser(input: LoginInput) {
  return requestJson<AuthResponse | MfaChallengeResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function googleLoginUser(input: { idToken: string }) {
  return requestJson<AuthResponse>("/auth/google-login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function appleLoginUser(input: { idToken: string; authorizationCode?: string; name?: string }) {
  return requestJson<AuthResponse>("/auth/apple-login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  // Register does NOT log the user in — it creates the account and emails a
  // verification link. No tokens are returned; the user must verify first.
  return requestJson<{ message: string; verificationRequired?: boolean; verificationUrl?: string }>(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function refreshAccessToken(refreshToken: string) {
  return requestJson<RefreshResponse>("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
}

export async function revokeSession(refreshToken: string) {
  return requestJson<void>("/auth/logout", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
}

export async function requestPasswordReset(email: string) {
  return requestJson<{ message?: string; resetUrl?: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(input: { token: string; newPassword: string }) {
  return requestJson<{ message?: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function verifyEmail(token: string) {
  return requestJson<{ message?: string }>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function resendVerificationEmail(email: string) {
  return requestJson<{ message?: string; verificationUrl?: string }>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
