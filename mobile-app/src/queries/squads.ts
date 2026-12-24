import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createShadowTeam,
  deleteShadowTeam,
  getShadowTeam,
  getShadowTeams,
  updateShadowTeam,
} from "@/src/api/shadowTeams";
import { useAuth } from "@/src/context/AuthContext";
import type { ShadowTeamAssignment, ShadowTeamDetail, ShadowTeamFormation } from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";

export function useSquads() {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.squadList(session?.id),
    enabled: isAuthenticated,
    queryFn: () => authorized(getShadowTeams),
  });
}

export function useSquad(squadId: string) {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.squad(session?.id, squadId),
    enabled: isAuthenticated && Boolean(squadId),
    queryFn: () => authorized((token) => getShadowTeam(token, squadId)),
  });
}

/** Mutations stay pending until the updated squads have arrived. */
export function useSquadMutations() {
  const userId = useAuth().session?.id;
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.squads });
  return {
    create: useMutation({
      mutationFn: (input: { name: string; formation: ShadowTeamFormation }) =>
        authorized((token) => createShadowTeam(token, input)),
      onSuccess: refresh,
    }),
    assign: useMutation({
      mutationFn: ({ squad, assignments }: { squad: ShadowTeamDetail; assignments: ShadowTeamAssignment[] }) =>
        authorized((token) =>
          updateShadowTeam(token, squad._id, {
            name: squad.name,
            formation: squad.formation,
            assignments,
          }),
        ),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (squadId: string) => authorized((token) => deleteShadowTeam(token, squadId)),
      // The deleted squad itself cannot be loaded again.
      onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.squadList(userId) }),
    }),
  };
}
