import { requestJson } from "@/src/api/client";
import type { RecruitmentCandidate, RecruitmentCandidateInput } from "@/src/data/Types";

export async function getRecruitmentCandidates(accessToken: string) {
  return requestJson<RecruitmentCandidate[]>("/recruitment/candidates", { accessToken });
}

export async function createRecruitmentCandidate(
  accessToken: string,
  input: RecruitmentCandidateInput,
) {
  return requestJson<RecruitmentCandidate>("/recruitment/candidates", {
    method: "POST",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function updateRecruitmentCandidate(
  accessToken: string,
  candidateId: string,
  input: RecruitmentCandidateInput,
) {
  return requestJson<RecruitmentCandidate>(`/recruitment/candidates/${candidateId}`, {
    method: "PUT",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function deleteRecruitmentCandidate(accessToken: string, candidateId: string) {
  return requestJson<void>(`/recruitment/candidates/${candidateId}`, {
    method: "DELETE",
    accessToken,
  });
}
