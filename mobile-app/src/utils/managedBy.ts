import type { AccountProfile } from "@/src/data/Types";

/** Who manages the password and MFA. Undefined when the account has its own password. */
export const managedByProvider = (provider?: AccountProfile["authProvider"]) =>
  provider === "google" ? "Google" : provider === "apple" ? "Apple" : undefined;
