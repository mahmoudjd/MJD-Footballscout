import { z } from "zod"

export const ScoutingDecisionSchema = z.enum(["watch", "sign", "reject"])

export const ScoutingReportSchema = z.object({
  _id: z.string(),
  playerId: z.string(),
  userId: z.string(),
  rating: z.number(),
  decision: ScoutingDecisionSchema,
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  notes: z.string(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const ScoutingReportInputSchema = z.object({
  rating: z.number().min(1).max(10),
  decision: ScoutingDecisionSchema,
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  notes: z.string(),
})

export const ScoutingReportSummarySchema = z.object({
  totalReports: z.number(),
  averageRating: z.number().nullable(),
  decisions: z.object({
    watch: z.number(),
    sign: z.number(),
    reject: z.number(),
  }),
})

export const PlayerReportsResponseSchema = z.object({
  reports: z.array(ScoutingReportSchema),
  summary: ScoutingReportSummarySchema,
})

export type ScoutingReportType = z.infer<typeof ScoutingReportSchema>
export type ScoutingReportInputType = z.infer<typeof ScoutingReportInputSchema>
export type PlayerReportsResponseType = z.infer<typeof PlayerReportsResponseSchema>
