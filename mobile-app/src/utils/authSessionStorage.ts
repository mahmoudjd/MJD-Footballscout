import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system/legacy";
import { AuthSession } from "@/src/data/Types";

// Native: session lives in the Keychain (iOS) / Keystore (Android) via SecureStore,
// never in plaintext. Web: localStorage (no secure store in the browser).
const STORAGE_KEY = "mjd.auth.session";
const KEYCHAIN = { keychainService: "mjd.football.auth" };
const LEGACY_FILE_NAME = "mjd-auth-session.json"; // pre-2.0 plaintext file, migrated then deleted

function isValidSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.email === "string" &&
    (candidate.role === "admin" || candidate.role === "user") &&
    typeof candidate.accessToken === "string" &&
    typeof candidate.refreshToken === "string" &&
    typeof candidate.expiresAt === "number"
  );
}

function legacyFileUri() {
  return FileSystem.documentDirectory ? `${FileSystem.documentDirectory}${LEGACY_FILE_NAME}` : null;
}

export async function saveAuthSession(session: AuthSession | null) {
  if (Platform.OS === "web") {
    if (typeof window === "undefined") return;
    if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(STORAGE_KEY);
    return;
  }

  if (!session) {
    await SecureStore.deleteItemAsync(STORAGE_KEY, KEYCHAIN).catch(() => {});
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(session), KEYCHAIN);
}

export async function loadAuthSession(): Promise<AuthSession | null> {
  try {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") return null;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      return isValidSession(parsed) ? parsed : null;
    }

    let raw = await SecureStore.getItemAsync(STORAGE_KEY, KEYCHAIN);

    // One-time migration from the old plaintext file (pre-secure-store builds).
    if (!raw) {
      raw = await migrateLegacyFile();
    }

    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidSession(parsed) ? parsed : null;
  } catch {
    // Read failure → treat as signed out.
    return null;
  }
}

async function migrateLegacyFile(): Promise<string | null> {
  const uri = legacyFileUri();
  if (!uri) return null;
  try {
    const raw = await FileSystem.readAsStringAsync(uri);
    if (raw && isValidSession(JSON.parse(raw))) {
      // Migrate into SecureStore and drop the plaintext copy.
      await SecureStore.setItemAsync(STORAGE_KEY, raw, KEYCHAIN);
      await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      return raw;
    }
  } catch {
    // no legacy file / unreadable — nothing to migrate
  }
  return null;
}
