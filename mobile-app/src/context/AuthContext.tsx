import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AuthResponse, AuthSession, LoginInput } from "@/src/data/Types";
import {
  appleLoginUser,
  googleLoginUser,
  loginUser,
  refreshAccessToken,
  registerUser,
  revokeSession,
} from "@/src/api/auth";
import { ApiError } from "@/src/api/client";
import { loadAuthSession, saveAuthSession } from "@/src/utils/authSessionStorage";

const SESSION_TTL_MS = 60 * 60 * 1000;
const REFRESH_THRESHOLD_MS = 5 * 60 * 1000;

type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

type AuthContextType = {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isAuthReady: boolean;
  isAuthLoading: boolean;
  /** Resolves with a challenge token, and no session, when an MFA code is still needed. */
  login: (input: LoginInput) => Promise<{ mfaChallengeToken?: string }>;
  loginWithGoogleIdToken: (idToken: string) => Promise<AuthSession>;
  loginWithApple: (input: Parameters<typeof appleLoginUser>[0]) => Promise<AuthSession>;
  register: (input: RegisterInput) => Promise<{ verificationRequired: boolean }>;
  logout: () => void;
  refreshSession: () => Promise<AuthSession | null>;
  /** Changes single fields, so a token that was refreshed meanwhile is kept. */
  updateSession: (changes: Partial<AuthSession>) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Only a 401 means the session is over. Offline or during an outage it stays and is refreshed later. */
function isSessionRejected(error: unknown) {
  return error instanceof ApiError && error.status === 401;
}

function toSession(response: AuthResponse): AuthSession {
  return {
    id: response.id,
    name: response.name,
    email: response.email,
    role: response.role,
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  // A slow request may refresh from an older render; it must not reuse the replaced token.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const refreshInFlightRef = useRef<Promise<AuthSession | null> | null>(null);

  useEffect(() => {
    let isMounted = true;

    const hydrateSession = async () => {
      setIsAuthLoading(true);
      try {
        const storedSession = await loadAuthSession();
        if (!isMounted) return;
        if (!storedSession) {
          setSession(null);
          return;
        }

        const shouldRefreshSoon = storedSession.expiresAt <= Date.now() + REFRESH_THRESHOLD_MS;
        if (!shouldRefreshSoon) {
          setSession(storedSession);
          return;
        }

        try {
          const refreshed = await refreshAccessToken(storedSession.refreshToken);
          if (!isMounted) return;
          const refreshedSession: AuthSession = {
            ...storedSession,
            accessToken: refreshed.accessToken,
            refreshToken: refreshed.refreshToken || storedSession.refreshToken,
            role: refreshed.role || storedSession.role,
            expiresAt: Date.now() + SESSION_TTL_MS,
          };
          setSession(refreshedSession);
          await saveAuthSession(refreshedSession);
        } catch (error) {
          if (!isMounted) return;
          if (!isSessionRejected(error)) {
            setSession((current) => current ?? storedSession);
            return;
          }
          setSession(null);
          await saveAuthSession(null);
        }
      } finally {
        if (isMounted) {
          setIsAuthLoading(false);
          setIsAuthReady(true);
        }
      }
    };

    hydrateSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (input: LoginInput) => {
    setIsAuthLoading(true);
    try {
      const response = await loginUser(input);
      if ("mfaRequired" in response) return { mfaChallengeToken: response.mfaChallengeToken };
      const nextSession = toSession(response);
      setSession(nextSession);
      await saveAuthSession(nextSession);
      return {};
    } finally {
      setIsAuthLoading(false);
    }
  };

  const register = async (input: RegisterInput) => {
    // No session is created: the backend requires email verification before
    // the account can sign in. The caller routes the user to verify-email.
    setIsAuthLoading(true);
    try {
      const response = await registerUser(input);
      return { verificationRequired: response.verificationRequired !== false };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const loginWithProvider = async (request: Promise<AuthResponse>) => {
    setIsAuthLoading(true);
    try {
      const nextSession = toSession(await request);
      setSession(nextSession);
      await saveAuthSession(nextSession);
      return nextSession;
    } finally {
      setIsAuthLoading(false);
    }
  };

  const loginWithGoogleIdToken = (idToken: string) => loginWithProvider(googleLoginUser({ idToken }));
  const loginWithApple: AuthContextType["loginWithApple"] = (input) => loginWithProvider(appleLoginUser(input));

  const logout = () => {
    // Best effort: signing out locally must also work offline.
    if (session?.refreshToken) void revokeSession(session.refreshToken).catch(() => {});
    refreshInFlightRef.current = null;
    setSession(null);
    void saveAuthSession(null);
  };

  const refreshSession = async () => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const currentSession = sessionRef.current;
    if (!currentSession?.refreshToken) return null;

    refreshInFlightRef.current = (async () => {
      try {
        const refreshed = await refreshAccessToken(currentSession.refreshToken);
        const next: AuthSession = {
          ...currentSession,
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken || currentSession.refreshToken,
          role: refreshed.role || currentSession.role,
          expiresAt: Date.now() + SESSION_TTL_MS,
        };
        sessionRef.current = next;
        setSession(next);
        await saveAuthSession(next);
        return next;
      } catch (error) {
        if (!isSessionRejected(error)) return null;
        setSession(null);
        await saveAuthSession(null);
        return null;
      } finally {
        refreshInFlightRef.current = null;
      }
    })();

    return refreshInFlightRef.current;
  };

  const updateSession = (changes: Partial<AuthSession>) => {
    if (!sessionRef.current) return;
    const next = { ...sessionRef.current, ...changes };
    setSession(next);
    void saveAuthSession(next);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.accessToken),
      isAdmin: session?.role === "admin",
      isAuthReady,
      isAuthLoading,
      login,
      loginWithGoogleIdToken,
      loginWithApple,
      register,
      logout,
      refreshSession,
      updateSession,
    }),
    [session, isAuthReady, isAuthLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
