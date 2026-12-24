import { useMutation, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "@/lib/hooks/apiClient"
import { queryKeys } from "@/lib/react-query/query-keys"
import type { WatchlistDetailType, WatchlistType } from "@/lib/types/type"

interface ReorderWatchlistPlayersInput {
  watchlistId: string
  playerIds: string[]
}

async function reorderWatchlistPlayers(input: ReorderWatchlistPlayersInput) {
  const response = await apiClient.put<WatchlistType>(
    `/watchlists/${input.watchlistId}/players/reorder`,
    {
      playerIds: input.playerIds,
    },
  )
  return response.data
}

const reorderKey = ["watchlists", "reorder"]

/** Shows the new order right away and sends changes one after the other. */
export function useReorderWatchlistPlayersMutation({ onError }: { onError: () => void }) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: reorderKey,
    scope: { id: reorderKey.join() },
    mutationFn: reorderWatchlistPlayers,
    onMutate: async ({ watchlistId, playerIds }) => {
      const queryKey = queryKeys.watchlists.detail(watchlistId)
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<WatchlistDetailType>(queryKey)
      if (previous)
        queryClient.setQueryData<WatchlistDetailType>(queryKey, {
          ...previous,
          playerIds,
          players: previous.players.toSorted(
            (a, b) => playerIds.indexOf(a._id) - playerIds.indexOf(b._id),
          ),
        })
      return previous
    },
    onError: (_error, { watchlistId }, previous) => {
      queryClient.setQueryData(queryKeys.watchlists.detail(watchlistId), previous)
      onError()
    },
    onSettled: () => {
      // An earlier list would undo the changes that are still on their way.
      if (queryClient.isMutating({ mutationKey: reorderKey }) === 1)
        return queryClient.invalidateQueries({ queryKey: queryKeys.watchlists.all })
    },
  })
}
