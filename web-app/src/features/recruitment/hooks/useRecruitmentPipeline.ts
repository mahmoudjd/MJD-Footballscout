import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createRecruitmentCandidate,
  deleteRecruitmentCandidate,
  fetchRecruitmentCandidates,
  fetchRecruitmentWorkspace,
  updateRecruitmentCandidate,
  updateRecruitmentWorkspace,
} from "@/features/recruitment/api/recruitment-api"
import { queryKeys } from "@/lib/react-query/query-keys"
import type { RecruitmentCandidateInputType, RecruitmentCandidateType } from "@/lib/types/type"

const updateKey = ["recruitment", "update-candidate"]

export function useRecruitmentCandidates(enabled = true) {
  return useQuery({
    queryKey: queryKeys.recruitment.candidates,
    queryFn: fetchRecruitmentCandidates,
    enabled,
  })
}

export function useRecruitmentPipelineMutations() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.recruitment.candidates })
  // Same order as the API: last changed first.
  const showFirst = (changed: RecruitmentCandidateType) =>
    queryClient.setQueryData<RecruitmentCandidateType[]>(
      queryKeys.recruitment.candidates,
      (current) =>
        current && [changed, ...current.filter((candidate) => candidate._id !== changed._id)],
    )
  return {
    create: useMutation({ mutationFn: createRecruitmentCandidate, onSuccess: refresh }),
    // The card moves right away. Changes are sent one after the other.
    update: useMutation({
      mutationKey: updateKey,
      scope: { id: updateKey.join() },
      mutationFn: ({ id, payload }: { id: string; payload: RecruitmentCandidateInputType }) =>
        updateRecruitmentCandidate(id, payload),
      onMutate: async ({ id, payload }) => {
        await queryClient.cancelQueries({ queryKey: queryKeys.recruitment.candidates })
        const previous = queryClient
          .getQueryData<RecruitmentCandidateType[]>(queryKeys.recruitment.candidates)
          ?.find((candidate) => candidate._id === id)
        if (previous) showFirst({ ...previous, ...payload })
        return previous
      },
      onError: (_error, _input, previous) => {
        if (previous) showFirst(previous)
      },
      onSettled: () => {
        // An earlier list would undo the changes that are still on their way.
        if (queryClient.isMutating({ mutationKey: updateKey }) === 1) return refresh()
      },
    }),
    remove: useMutation({ mutationFn: deleteRecruitmentCandidate, onSuccess: refresh }),
  }
}

export function useRecruitmentWorkspace(enabled = true) {
  return useQuery({
    queryKey: queryKeys.recruitment.workspace,
    queryFn: fetchRecruitmentWorkspace,
    enabled,
  })
}

export function useRecruitmentWorkspaceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateRecruitmentWorkspace,
    onSuccess: (workspace) => queryClient.setQueryData(queryKeys.recruitment.workspace, workspace),
  })
}
