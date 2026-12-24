import { getSession } from "next-auth/react"
import type { Session } from "next-auth"

let accessToken: string | null = null
let validUntil = 0
let pendingRequest: Promise<string | null> | null = null

let markSessionReady: () => void
const sessionReady = new Promise<void>((resolve) => {
  markSessionReady = resolve
})

/** Takes over the session that SessionProvider has loaded, so requests need not load it again. */
export function setSessionForRequests(session: Session | null) {
  const now = Date.now()
  const expiresAt = session?.user.expiresAt
  accessToken = session?.user.accessToken || null
  validUntil = typeof expiresAt === "number" ? Math.max(now, expiresAt - 30_000) : now + 15_000
  markSessionReady()
}

export function resetAccessToken() {
  accessToken = null
  validUntil = 0
  pendingRequest = null
}

export async function getAccessToken() {
  await sessionReady
  if (Date.now() < validUntil) return accessToken

  pendingRequest ??= getSession()
    .then((session) => {
      setSessionForRequests(session)
      return accessToken
    })
    .finally(() => {
      pendingRequest = null
    })
  return pendingRequest
}
