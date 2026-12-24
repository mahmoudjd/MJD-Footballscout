import { useCallback } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  comparePlayers,
  deletePlayer,
  deleteScoutingReport,
  fetchPlayer,
  getAdvancedPlayers,
  getAllPlayers,
  getPlayerHistory,
  getPlayerReports,
  getSearchNotice,
  getSimilarPlayers,
  saveSearchedPlayer,
  updateAllPlayers,
  updatePlayer,
  upsertPlayerReport,
} from "@/src/api/players";
import { useAuth } from "@/src/context/AuthContext";
import type {
  AdvancedPlayersFilters,
  PlayerType,
  ScoutingReportInput,
  SearchPlayerType,
} from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";

/** Many screens need the same players, so they share one request for a short time. */
const staleTime = 30_000;

export function useAllPlayers() {
  return useQuery({ queryKey: queryKeys.allPlayers, queryFn: getAllPlayers, staleTime });
}

/** Without filters nothing is loaded. The previous page stays until the next one has arrived. */
export function usePlayerPage(filters: AdvancedPlayersFilters | null) {
  return useQuery({
    queryKey: queryKeys.playerPage(filters ?? {}),
    enabled: Boolean(filters),
    queryFn: () => getAdvancedPlayers(filters ?? {}),
    placeholderData: keepPreviousData,
    staleTime,
  });
}

export function useRefreshPlayerLists() {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.playerLists }),
    [queryClient],
  );
}

export function useSearchNotice() {
  return useQuery({ queryKey: queryKeys.searchNotice, queryFn: getSearchNotice });
}

export function usePlayer(playerId: string) {
  const { isAuthenticated } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.player(playerId),
    enabled: isAuthenticated && Boolean(playerId),
    queryFn: () => authorized((token) => fetchPlayer(playerId, token)),
    staleTime,
  });
}

export function useSimilarPlayers(playerId: string) {
  const { isAuthenticated } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.similarPlayers(playerId),
    enabled: isAuthenticated,
    queryFn: () => authorized((token) => getSimilarPlayers(token, playerId, 6)),
    staleTime,
  });
}

export function usePlayerReports(playerId: string) {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: [...queryKeys.scouting(session?.id, playerId), "reports"],
    enabled: isAuthenticated,
    queryFn: () => authorized((token) => getPlayerReports(token, playerId)),
    staleTime,
  });
}

export function usePlayerHistory(playerId: string) {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: [...queryKeys.scouting(session?.id, playerId), "history"],
    enabled: isAuthenticated,
    queryFn: () => authorized((token) => getPlayerHistory(token, playerId, 40)),
    staleTime,
  });
}

/** Stays pending until the updated reports and the history have arrived. */
export function useReportMutations(playerId: string) {
  const { session } = useAuth();
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.scouting(session?.id, playerId) });
  return {
    save: useMutation({
      mutationFn: (report: ScoutingReportInput) =>
        authorized((token) => upsertPlayerReport(token, playerId, report)),
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: (reportId: string) =>
        authorized((token) => deleteScoutingReport(token, reportId)),
      onSuccess,
    }),
  };
}

/** Lists that are not on screen are loaded again when they are opened. */
function markListsStale(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.playerLists, refetchType: "none" });
}

export function useUpdatePlayer(playerId: string) {
  const { session } = useAuth();
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authorized((token) => updatePlayer(playerId, token)),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.player(playerId), updated);
      markListsStale(queryClient);
      return queryClient.invalidateQueries({
        queryKey: queryKeys.scouting(session?.id, playerId),
      });
    },
  });
}

export function useDeletePlayer(playerId: string) {
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authorized((token) => deletePlayer(playerId, token)),
    onSuccess: () => markListsStale(queryClient),
  });
}

export function useUpdateAllPlayers() {
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authorized(updateAllPlayers),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.players }),
  });
}

/** Saves a player that was found in the search and adds it to the loaded list. */
export function useSavePlayer() {
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  return async (player: SearchPlayerType) => {
    const saved = await authorized((token) => saveSearchedPlayer(token, player));
    queryClient.setQueryData<PlayerType[]>(queryKeys.allPlayers, (players) =>
      players?.some(({ _id }) => _id === saved._id) ? players : players && [saved, ...players],
    );
    markListsStale(queryClient);
    return saved;
  };
}

export function useComparePlayers() {
  const authorized = useAuthorizedRequest();
  return useMutation({
    mutationFn: (ids: string[] | "all") =>
      authorized((accessToken) =>
        comparePlayers(ids === "all" ? { accessToken, all: true } : { accessToken, ids }),
      ),
  });
}
