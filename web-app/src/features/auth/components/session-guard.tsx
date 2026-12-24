"use client"

import { useEffect, useLayoutEffect } from "react"
import { signOut, useSession } from "next-auth/react"
import { setSessionForRequests } from "@/lib/hooks/access-token"
import { shouldForceSignOutForSessionError } from "@/features/auth/auth-errors"

export default function SessionGuard({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const sessionError = session?.error
  const shouldForceSignOut = shouldForceSignOutForSessionError(sessionError)

  // A layout effect runs before the effects that start queries, so after a
  // sign-in no query is sent with the old token.
  useLayoutEffect(() => {
    if (status !== "loading") setSessionForRequests(session)
  }, [status, session])

  useEffect(() => {
    if (status === "authenticated" && shouldForceSignOut) {
      void signOut({
        callbackUrl: `/login?error=${encodeURIComponent(sessionError || "AuthError")}&callbackUrl=${encodeURIComponent(
          `${window.location.pathname}${window.location.search}`,
        )}`,
      })
    }
  }, [status, sessionError, shouldForceSignOut])

  return <>{children}</>
}
