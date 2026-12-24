import { apiClient } from "@/lib/hooks/apiClient"
import type { WatchlistDetailType, WatchlistInputType, WatchlistType } from "@/lib/types/watchlist"

export async function fetchWatchlists() {
  const response = await apiClient.get<WatchlistType[]>("/watchlists")
  return response.data
}

export async function fetchWatchlist(watchlistId: string) {
  const response = await apiClient.get<WatchlistDetailType>(`/watchlists/${watchlistId}`)
  return response.data
}

export async function createWatchlist(input: WatchlistInputType) {
  const response = await apiClient.post<WatchlistType>("/watchlists", input)
  return response.data
}

interface UpdateWatchlistInput {
  watchlistId: string
  payload: WatchlistInputType
}

export async function updateWatchlist(input: UpdateWatchlistInput) {
  const response = await apiClient.put<WatchlistType>(
    `/watchlists/${input.watchlistId}`,
    input.payload,
  )
  return response.data
}

export async function deleteWatchlist(input: { watchlistId: string }) {
  await apiClient.delete(`/watchlists/${input.watchlistId}`)
}

interface WatchlistPlayerInput {
  watchlistId: string
  playerId: string
}

export async function addPlayersToWatchlist(input: { watchlistId: string; playerIds: string[] }) {
  const response = await apiClient.post<WatchlistType>(`/watchlists/${input.watchlistId}/players`, {
    playerIds: input.playerIds,
  })
  return response.data
}

export async function removePlayerFromWatchlist(input: WatchlistPlayerInput) {
  const response = await apiClient.delete<WatchlistType>(
    `/watchlists/${input.watchlistId}/players/${input.playerId}`,
  )
  return response.data
}

interface ReorderWatchlistPlayersInput {
  watchlistId: string
  playerIds: string[]
}

export async function reorderWatchlistPlayers(input: ReorderWatchlistPlayersInput) {
  const response = await apiClient.put<WatchlistType>(
    `/watchlists/${input.watchlistId}/players/reorder`,
    {
      playerIds: input.playerIds,
    },
  )
  return response.data
}
