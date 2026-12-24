import type { RecruitmentCandidateType } from "@/lib/types/recruitment"
export function getPipelineMetrics(candidates: RecruitmentCandidateType[]) {
  const now = Date.now()
  const nextWeek = now + 7 * 24 * 60 * 60 * 1000
  return {
    active: candidates.filter((candidate) => candidate.stage !== "rejected").length,
    decisionReady: candidates.filter((candidate) =>
      ["shortlist", "approval", "negotiation"].includes(candidate.stage),
    ).length,
    critical: candidates.filter(
      (candidate) => candidate.priority === "critical" && candidate.stage !== "rejected",
    ).length,
    dueSoon: candidates.filter((candidate) => {
      if (!candidate.deadline || candidate.stage === "rejected") return false
      const time = new Date(candidate.deadline).getTime()
      return !Number.isNaN(time) && time <= nextWeek
    }).length,
  }
}
