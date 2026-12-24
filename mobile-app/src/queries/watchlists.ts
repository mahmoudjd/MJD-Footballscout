import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addPlayerToWatchlist,
  createWatchlist,
  deleteWatchlist,
  getWatchlistById,
  getWatchlists,
  removePlayerFromWatchlist,
  reorderWatchlistPlayers,
} from "@/src/api/watchlists";
import { useAuth } from "@/src/context/AuthContext";
import { queryKeys } from "@/src/queries/queryKeys";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";

export function useWatchlists() {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.watchlistList(session?.id),
    enabled: isAuthenticated,
    queryFn: () => authorized(getWatchlists),
  });
}

export function useWatchlist(watchlistId: string) {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.watchlist(session?.id, watchlistId),
    enabled: isAuthenticated && Boolean(watchlistId),
    queryFn: () => authorized((token) => getWatchlistById(token, watchlistId)),
  });
}

/** Mutations stay pending until the updated lists have arrived. */
export function useWatchlistMutations() {
  const userId = useAuth().session?.id;
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.watchlists });
  return {
    refresh,
    /** Several players are added in a row; call `refresh` once at the end. */
    addPlayer: (watchlistId: string, playerId: string) =>
      authorized((token) => addPlayerToWatchlist(token, watchlistId, playerId)),
    create: useMutation({
      mutationFn: (input: { name: string; description: string }) =>
        authorized((token) => createWatchlist(token, input)),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (watchlistId: string) =>
        authorized((token) => deleteWatchlist(token, watchlistId)),
      // The deleted watchlist itself cannot be loaded again.
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.watchlistList(userId) }),
    }),
    removePlayer: useMutation({
      mutationFn: ({ watchlistId, playerId }: { watchlistId: string; playerId: string }) =>
        authorized((token) => removePlayerFromWatchlist(token, watchlistId, playerId)),
      onSuccess: refresh,
    }),
    reorder: useMutation({
      mutationFn: ({ watchlistId, playerIds }: { watchlistId: string; playerIds: string[] }) =>
        authorized((token) => reorderWatchlistPlayers(token, watchlistId, playerIds)),
      onSuccess: refresh,
    }),
  };
}
