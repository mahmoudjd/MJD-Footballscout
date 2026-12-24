import { useMutation, useQuery } from "@tanstack/react-query"
import type { SearchPlayerType } from "@/lib/types/player"
import { apiClient } from "@/lib/hooks/apiClient"

export function usePlayerSearchMutation() {
  return useMutation({
    mutationFn: (name: string) => searchPlayers(name),
  })
}

export function useCatalogueSuggestions(name: string, enabled: boolean) {
  return useQuery({
    queryKey: ["players", "transfermarkt", name],
    enabled: enabled && name.length >= 3 && name.length <= 100,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<SearchPlayerType[]>("/search/transfermarkt", {
          params: { name },
          signal,
        })
      ).data,
    staleTime: 60000,
    retry: false,
  })
}

export function useSearchNoticeQuery() {
  return useQuery({
    queryKey: ["search-status"],
    queryFn: async () =>
      (await apiClient.get<{ notice: string | null }>(`/search/status`)).data.notice,
    staleTime: 5 * 60 * 1000,
  })
}

async function searchPlayers(name: string) {
  const response = await apiClient.post<SearchPlayerType[]>(`/search`, { name })
  return response.data
}
