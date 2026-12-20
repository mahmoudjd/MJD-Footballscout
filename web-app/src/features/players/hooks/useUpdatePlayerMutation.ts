import { useMutation, type UseMutationOptions } from "@tanstack/react-query"
import { updatePlayerById, type UpdatedPlayer } from "@/features/players/api/players-api"

interface UpdatePlayerMutationInput {
  playerId: string
}

export function useUpdatePlayerMutation(
  options?: UseMutationOptions<UpdatedPlayer, Error, UpdatePlayerMutationInput>,
) {
  return useMutation<UpdatedPlayer, Error, UpdatePlayerMutationInput>({
    ...options,
    mutationFn: (input) => updatePlayerById(input.playerId),
  })
}
