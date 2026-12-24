import { z } from "zod"
import { PlayerReferenceSchema } from "@/lib/types/player"

export const RecruitmentStageSchema = z.enum([
  "discovered",
  "video_review",
  "live_scouting",
  "shortlist",
  "approval",
  "negotiation",
  "rejected",
])

export const RecruitmentPrioritySchema = z.enum(["low", "medium", "high", "critical"])

export const RecruitmentCandidateInputSchema = z.object({
  playerId: z.string(),
  stage: RecruitmentStageSchema,
  priority: RecruitmentPrioritySchema,
  assignee: z.string(),
  deadline: z.coerce.date().nullable(),
  notes: z.string(),
})

export const RecruitmentCandidateSchema = RecruitmentCandidateInputSchema.extend({
  _id: z.string(),
  userId: z.string(),
  player: PlayerReferenceSchema.nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const WeightedCriterionSchema = z.object({
  id: z.string(),
  label: z.string(),
  weight: z.number(),
})

export const RecruitmentTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  positionGroup: z.enum(["All", "Goalkeeper", "Defender", "Midfielder", "Forward"]),
  criteria: z.array(WeightedCriterionSchema),
})

export const ReplacementPlanSchema = z.object({
  id: z.string(),
  incumbentPlayerId: z.string(),
  reason: z.enum(["contract_end", "sale", "performance", "age", "depth"]),
  targetPlayerIds: z.array(z.string()),
  notes: z.string(),
})

export const SavedRecruitmentSearchSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.string(),
  minAge: z.number().nullable(),
  maxAge: z.number().nullable(),
  minElo: z.number().nullable(),
  maxElo: z.number().nullable(),
  maxValue: z.number().nullable(),
  alertsEnabled: z.boolean(),
  lastMatchCount: z.number(),
})

export const FitProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  targetAge: z.number(),
  maxValue: z.number(),
  weights: z.object({ elo: z.number(), age: z.number(), value: z.number(), scouting: z.number() }),
})

export const RecruitmentWorkspaceInputSchema = z.object({
  templates: z.array(RecruitmentTemplateSchema),
  replacementPlans: z.array(ReplacementPlanSchema),
  savedSearches: z.array(SavedRecruitmentSearchSchema),
  fitProfiles: z.array(FitProfileSchema),
})

export const RecruitmentWorkspaceSchema = RecruitmentWorkspaceInputSchema.extend({
  _id: z.string(),
  userId: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type RecruitmentStageType = z.infer<typeof RecruitmentStageSchema>
export type RecruitmentPriorityType = z.infer<typeof RecruitmentPrioritySchema>
export type RecruitmentCandidateInputType = z.infer<typeof RecruitmentCandidateInputSchema>
export type RecruitmentCandidateType = z.infer<typeof RecruitmentCandidateSchema>
export type RecruitmentTemplateType = z.infer<typeof RecruitmentTemplateSchema>
export type SavedRecruitmentSearchType = z.infer<typeof SavedRecruitmentSearchSchema>
export type FitProfileType = z.infer<typeof FitProfileSchema>
export type RecruitmentWorkspaceInputType = z.infer<typeof RecruitmentWorkspaceInputSchema>
