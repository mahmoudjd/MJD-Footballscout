import { requestJson } from "@/src/api/client";
import type { WatchlistDetails, WatchlistSummary } from "@/src/data/Types";

export async function getWatchlists(accessToken: string) {
  return requestJson<WatchlistSummary[]>("/watchlists", { accessToken });
}

export async function createWatchlist(
  accessToken: string,
  input: { name: string; description?: string },
) {
  return requestJson<WatchlistSummary>("/watchlists", {
    method: "POST",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function getWatchlistById(accessToken: string, watchlistId: string) {
  return requestJson<WatchlistDetails>(`/watchlists/${watchlistId}`, {
    accessToken,
  });
}

export async function reorderWatchlistPlayers(
  accessToken: string,
  watchlistId: string,
  playerIds: string[],
) {
  return requestJson<WatchlistDetails>(`/watchlists/${watchlistId}/players/reorder`, {
    method: "PUT",
    accessToken,
    body: JSON.stringify({ playerIds }),
  });
}

export async function addPlayersToWatchlist(
  accessToken: string,
  watchlistId: string,
  playerIds: string[],
) {
  return requestJson<WatchlistDetails>(`/watchlists/${watchlistId}/players`, {
    method: "POST",
    accessToken,
    body: JSON.stringify({ playerIds }),
  });
}

export async function removePlayerFromWatchlist(
  accessToken: string,
  watchlistId: string,
  playerId: string,
) {
  return requestJson<WatchlistDetails>(`/watchlists/${watchlistId}/players/${playerId}`, {
    method: "DELETE",
    accessToken,
  });
}

export async function deleteWatchlist(accessToken: string, watchlistId: string) {
  return requestJson<void>(`/watchlists/${watchlistId}`, {
    method: "DELETE",
    accessToken,
  });
}
