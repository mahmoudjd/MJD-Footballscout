import { ApiError, requestJson } from "@/src/api/client";
import type {
  AdvancedPlayersFilters,
  AdvancedPlayersResponse,
  ComparePlayersResponse,
  PlayerHighlightsResponse,
  PlayerHistoryResponse,
  PlayerReportsResponse,
  PlayerStatsResponse,
  PlayerType,
  ScoutingReport,
  ScoutingReportInput,
  SearchPlayerType,
  SimilarPlayersResponse,
} from "@/src/data/Types";

// Several screens (Search on every focus, Compare, Watchlists, Recruitment, filters)
// need the full list; share one request for a short window instead of refetching.
// ponytail: module-level 30s cache; move to a query library if staleness rules grow.
const PLAYERS_TTL_MS = 30_000;
let playersCache: { at: number; promise: Promise<PlayerType[]> } | null = null;

export function invalidatePlayersCache() {
  playersCache = null;
}

export async function getAllPlayers(_accessToken?: string) {
  if (!playersCache || Date.now() - playersCache.at > PLAYERS_TTL_MS) {
    const promise = requestJson<PlayerType[]>("/players");
    playersCache = { at: Date.now(), promise };
    promise.catch(() => {
      if (playersCache?.promise === promise) playersCache = null;
    });
  }
  return playersCache.promise;
}

export async function getPlayersHighlights() {
  return requestJson<PlayerHighlightsResponse>("/players/highlights");
}

export async function getAdvancedPlayers(filters: AdvancedPlayersFilters) {
  const params = new URLSearchParams();

  const append = (key: string, value: unknown) => {
    if (value === null || value === undefined) return;
    const stringValue = String(value).trim();
    if (!stringValue) return;
    params.set(key, stringValue);
  };

  append("position", filters.position);
  append("country", filters.country);
  append("club", filters.club);
  append("minAge", filters.minAge);
  append("maxAge", filters.maxAge);
  append("minElo", filters.minElo);
  append("maxElo", filters.maxElo);
  append("minValue", filters.minValue);
  append("maxValue", filters.maxValue);
  append("sortBy", filters.sortBy);
  append("order", filters.order);
  append("limit", filters.limit);
  append("offset", filters.offset);

  const query = params.toString();
  return requestJson<AdvancedPlayersResponse>(`/players/advanced${query ? `?${query}` : ""}`);
}

export async function getPlayersStats() {
  return requestJson<PlayerStatsResponse>("/players/stats");
}

export async function getSearchNotice() {
  return (await requestJson<{ notice: string | null }>("/search/status")).notice;
}

export async function searchPlayers(name: string) {
  return requestJson<SearchPlayerType[]>("/search", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

/** Type-ahead: only asks the local catalogue, so it does not use up the web search quota. */
export async function suggestPlayers(accessToken: string, name: string) {
  return requestJson<SearchPlayerType[]>(`/search/transfermarkt?name=${encodeURIComponent(name)}`, {
    accessToken,
  });
}

export async function saveSearchedPlayer(accessToken: string, player: SearchPlayerType) {
  invalidatePlayersCache();
  return requestJson<PlayerType>("/players", {
    method: "POST",
    accessToken,
    // The server looks up catalogue players itself.
    body: JSON.stringify({
      data: player.transfermarktId ? { transfermarktId: player.transfermarktId } : player,
    }),
  });
}

export async function fetchPlayer(id: string, accessToken: string) {
  return requestJson<PlayerType>(`/players/${id}`, { accessToken });
}

export async function updatePlayer(id: string, accessToken: string) {
  invalidatePlayersCache();
  return requestJson<PlayerType>(`/players/${id}`, {
    method: "PUT",
    accessToken,
  });
}

export async function deletePlayer(id: string, accessToken: string) {
  invalidatePlayersCache();
  return requestJson<void>(`/players/${id}`, {
    method: "DELETE",
    accessToken,
  });
}

export async function updateAllPlayers(accessToken: string) {
  invalidatePlayersCache();
  return requestJson<{ message: string }>(`/update-players`, {
    method: "PUT",
    accessToken,
  });
}

export async function comparePlayers(input: {
  accessToken: string;
  ids?: string[];
  all?: boolean;
}) {
  try {
    return await requestJson<ComparePlayersResponse>("/players/compare", {
      method: "POST",
      accessToken: input.accessToken,
      body: JSON.stringify(input.all ? { all: true } : { ids: input.ids || [] }),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      const query = input.all
        ? "/players/compare?all=true"
        : `/players/compare?ids=${encodeURIComponent((input.ids || []).join(","))}`;
      return requestJson<ComparePlayersResponse>(query, {
        method: "GET",
        accessToken: input.accessToken,
      });
    }
    throw error;
  }
}

export async function getPlayerReports(accessToken: string, playerId: string) {
  return requestJson<PlayerReportsResponse>(`/players/${playerId}/reports`, {
    accessToken,
  });
}

export async function upsertPlayerReport(
  accessToken: string,
  playerId: string,
  report: ScoutingReportInput,
) {
  return requestJson<ScoutingReport>(`/players/${playerId}/reports`, {
    method: "POST",
    accessToken,
    body: JSON.stringify(report),
  });
}

export async function deleteScoutingReport(accessToken: string, reportId: string) {
  return requestJson<void>(`/reports/${reportId}`, {
    method: "DELETE",
    accessToken,
  });
}

export async function getPlayerHistory(accessToken: string, playerId: string, limit = 30) {
  return requestJson<PlayerHistoryResponse>(`/players/${playerId}/history?limit=${limit}`, {
    accessToken,
  });
}

export async function getSimilarPlayers(accessToken: string, playerId: string, limit = 6) {
  return requestJson<SimilarPlayersResponse>(`/players/${playerId}/similar?limit=${limit}`, {
    accessToken,
  });
}
