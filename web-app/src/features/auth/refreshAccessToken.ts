import axios from "axios"
import { env } from "@/env"

interface RefreshTokenResponse {
  accessToken?: string
  refreshToken?: string
  role?: "admin" | "user"
  expiresIn?: number
}

/** The API rejected the refresh token: the session is over. Any other error may be temporary. */
export class RefreshTokenError extends Error {}

export async function refreshAccessToken(refreshToken: string) {
  try {
    const response = await axios.post<RefreshTokenResponse>(
      `${env.NEXT_PUBLIC_API_HOST}/auth/refresh`,
      {
        refreshToken,
      },
    )

    const refreshedTokens = response.data

    if (response.status === 401 || !refreshedTokens?.accessToken) {
      throw new RefreshTokenError("No access token returned")
    }

    return {
      accessToken: refreshedTokens.accessToken,
      refreshToken: refreshedTokens.refreshToken ?? refreshToken,
      expiresAt: Date.now() + (refreshedTokens.expiresIn || 3600) * 1000,
      role: refreshedTokens.role,
    }
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      throw new RefreshTokenError("Refresh token rejected", { cause: error })
    }

    throw error
  }
}
