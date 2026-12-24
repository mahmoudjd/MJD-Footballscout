import { z } from "zod"
import { PlayerSchema } from "@/lib/types/player"

export const CompareRankingItemSchema = z.object({
  playerId: z.string(),
  score: z.number(),
})

export const CompareMetricsSchema = z.object({
  highestElo: z.array(z.string()),
  highestMarketValue: z.array(z.string()),
  youngest: z.array(z.string()),
  recentlyUpdated: z.array(z.string()),
})

export const ComparePlayersResponseSchema = z.object({
  players: z.array(PlayerSchema),
  metrics: CompareMetricsSchema,
  ranking: z.array(CompareRankingItemSchema),
})

export type CompareMetricsType = z.infer<typeof CompareMetricsSchema>
export type ComparePlayersResponseType = z.infer<typeof ComparePlayersResponseSchema>
