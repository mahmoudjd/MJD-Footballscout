import axios from "axios"
import { env } from "@/env"
import { getAccessToken, resetAccessToken } from "@/lib/hooks/access-token"

const apiClient = axios.create({
  baseURL: env.NEXT_PUBLIC_API_HOST,
})

apiClient.interceptors.request.use(async (config) => {
  if (config.headers?.Authorization) {
    return config
  }

  const accessToken = await getAccessToken()

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      resetAccessToken()
    }
    return Promise.reject(error)
  },
)

export { apiClient }
