import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRecruitmentCandidate,
  deleteRecruitmentCandidate,
  getRecruitmentCandidates,
  updateRecruitmentCandidate,
} from "@/src/api/recruitment";
import { useAuth } from "@/src/context/AuthContext";
import type { RecruitmentCandidate, RecruitmentCandidateInput } from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";

export function useCandidates() {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.candidateList(session?.id),
    enabled: isAuthenticated,
    queryFn: () => authorized(getRecruitmentCandidates),
  });
}

export function useCandidateMutations() {
  const userId = useAuth().session?.id;
  const authorized = useAuthorizedRequest();
  const queryClient = useQueryClient();
  // The API lists the last changed candidate first. Editing the loaded list
  // instead of loading it again keeps a card in its place.
  const edit = (change: (candidates: RecruitmentCandidate[]) => RecruitmentCandidate[]) =>
    queryClient.setQueryData<RecruitmentCandidate[]>(
      queryKeys.candidateList(userId),
      (current) => current && change(current),
    );
  return {
    create: useMutation({
      mutationFn: (input: RecruitmentCandidateInput) =>
        authorized((token) => createRecruitmentCandidate(token, input)),
      onSuccess: (created) => edit((candidates) => [created, ...candidates]),
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: RecruitmentCandidateInput }) =>
        authorized((token) => updateRecruitmentCandidate(token, id, input)),
      onSuccess: (updated) =>
        edit((candidates) => candidates.map((item) => (item._id === updated._id ? updated : item))),
    }),
    remove: useMutation({
      mutationFn: (id: string) => authorized((token) => deleteRecruitmentCandidate(token, id)),
      onSuccess: (_result, id) =>
        edit((candidates) => candidates.filter((item) => item._id !== id)),
    }),
  };
}
