import axios from "axios"

type ErrorResponse = {
  error?: string
  message?: string
}

export function getAxiosErrorStatus(error: unknown): number | undefined {
  if (!axios.isAxiosError(error)) return undefined
  return error.response?.status
}

export function getAxiosErrorMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError<ErrorResponse>(error)) return undefined
  return error.response?.data?.error || error.response?.data?.message
}

/**
 * Never log an AxiosError itself: its config holds the request body and headers,
 * i.e. passwords, refresh tokens and the proxy secret.
 */
export function describeErrorForLog(error: unknown) {
  return {
    message: error instanceof Error ? error.message : "Unknown error",
    status: getAxiosErrorStatus(error),
  }
}
