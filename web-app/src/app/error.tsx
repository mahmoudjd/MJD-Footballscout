"use client"

import { useEffect } from "react"
import { signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { PageContainer } from "@/components/ui/page-container"
import { PageLoading } from "@/components/ui/page-loading"
import { PageState } from "@/components/ui/page-state"
import { OutlineIcons } from "@/components/icons/outline-icons"

function isUnauthorizedError(error: Error) {
  const normalized = error.message.toLowerCase()
  return normalized.includes("401") || normalized.includes("unauthorized")
}

function resolveUserFacingErrorMessage(error: Error) {
  if (isUnauthorizedError(error)) {
    return "Your session is no longer valid. Please sign in again."
  }

  if (process.env.NODE_ENV === "development") {
    return error.message
  }

  return "An unexpected error occurred. Please try again."
}

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  const shouldSignOut = isUnauthorizedError(error)
  const userFacingMessage = resolveUserFacingErrorMessage(error)

  useEffect(() => {
    console.error("Global Error:", error)

    if (shouldSignOut) {
      void signOut({ callbackUrl: "/login" })
    }
  }, [error, shouldSignOut])

  if (error.message === "RefreshTokenError") {
    return <PageLoading label="Refreshing session" layout="account" />
  }
  return (
    <PageContainer size="wide">
      <PageState
        icon={OutlineIcons.ExclamationCircleIcon}
        tone="error"
        title="Couldn’t load the page"
        description={
          <>
            {userFacingMessage}
            {error.digest ? (
              <span className="mt-2 block text-xs">Error code: {error.digest}</span>
            ) : null}
          </>
        }
        action={
          <Button onClick={() => retry()}>
            Try again
            <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
        }
      />
    </PageContainer>
  )
}
