import { requestJson } from "@/src/api/client";
import type { AccountProfile, MfaSetupResponse } from "@/src/data/Types";

export async function getAccountProfile(accessToken: string) {
  return requestJson<AccountProfile>("/auth/me", { accessToken });
}

export async function updateAccountProfile(accessToken: string, name: string) {
  return requestJson<Pick<AccountProfile, "name" | "email" | "updatedAt">>("/auth/me", {
    method: "PATCH",
    accessToken,
    body: JSON.stringify({ name }),
  });
}

export async function changeAccountPassword(
  accessToken: string,
  input: { currentPassword: string; newPassword: string },
) {
  return requestJson<{ message: string }>("/auth/change-password", {
    method: "POST",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function deactivateAccount(
  accessToken: string,
  input: { password?: string; reason?: string },
) {
  return requestJson<{ message: string }>("/auth/me", {
    method: "DELETE",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function updateNotificationPreferences(
  accessToken: string,
  preferences: { securityEmailsEnabled?: boolean; onboardingEmailsEnabled?: boolean },
) {
  return requestJson<{ message: string } & typeof preferences>("/auth/notification-preferences", {
    method: "PATCH",
    accessToken,
    body: JSON.stringify(preferences),
  });
}

export async function startMfaSetup(accessToken: string, password?: string) {
  return requestJson<MfaSetupResponse>("/auth/mfa/setup", {
    method: "POST",
    accessToken,
    body: JSON.stringify({ password }),
  });
}

export async function enableMfa(accessToken: string, code: string) {
  return requestJson<{ message: string; recoveryCodes: string[] }>("/auth/mfa/enable", {
    method: "POST",
    accessToken,
    body: JSON.stringify({ code }),
  });
}

export async function disableMfa(
  accessToken: string,
  input: { code: string; password?: string },
) {
  return requestJson<{ message: string }>("/auth/mfa/disable", {
    method: "POST",
    accessToken,
    body: JSON.stringify(input),
  });
}
