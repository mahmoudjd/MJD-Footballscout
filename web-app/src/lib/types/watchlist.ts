import { z } from "zod"
import { PlayerSchema } from "@/lib/types/player"

export const WatchlistSchema = z.object({
  _id: z.string(),
  userId: z.string(),
  name: z.string(),
  description: z.string(),
  playerIds: z.array(z.string()),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  playerCount: z.number().optional(),
})

export const WatchlistDetailSchema = WatchlistSchema.extend({
  players: z.array(PlayerSchema),
})

export const WatchlistInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(""),
})

export type WatchlistType = z.infer<typeof WatchlistSchema>
export type WatchlistDetailType = z.infer<typeof WatchlistDetailSchema>
export type WatchlistInputType = z.infer<typeof WatchlistInputSchema>
