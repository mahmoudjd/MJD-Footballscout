import { requestJson } from "@/src/api/client";
import type { ShadowTeamAssignment, ShadowTeamDetail, ShadowTeamFormation, ShadowTeamSummary } from "@/src/data/Types";

export async function getShadowTeams(accessToken: string) {
  return requestJson<ShadowTeamSummary[]>("/shadow-teams", { accessToken });
}

export async function getShadowTeam(accessToken: string, teamId: string) {
  return requestJson<ShadowTeamDetail>(`/shadow-teams/${teamId}`, { accessToken });
}

export async function createShadowTeam(
  accessToken: string,
  input: { name: string; formation: ShadowTeamFormation },
) {
  return requestJson<ShadowTeamSummary>("/shadow-teams", {
    method: "POST",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function updateShadowTeam(
  accessToken: string,
  teamId: string,
  input: { name: string; formation: ShadowTeamFormation; assignments: ShadowTeamAssignment[] },
) {
  return requestJson<ShadowTeamSummary>(`/shadow-teams/${teamId}`, {
    method: "PUT",
    accessToken,
    body: JSON.stringify(input),
  });
}

export async function deleteShadowTeam(accessToken: string, teamId: string) {
  return requestJson<void>(`/shadow-teams/${teamId}`, {
    method: "DELETE",
    accessToken,
  });
}
