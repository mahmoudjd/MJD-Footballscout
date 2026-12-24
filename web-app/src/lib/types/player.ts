import { z } from "zod"

export const AwardSchema = z.object({
  name: z.string(),
  number: z.string(),
})

export const AttributeSchema = z.object({
  name: z.string(),
  value: z.string(),
})

export const TitleSchema = z.object({
  name: z.string(),
  number: z.string(),
})

export const TransferSchema = z.object({
  season: z.string(),
  team: z.string(),
  amount: z.string(),
})

export const PerformanceSchema = z.object({
  asOf: z.string(),
  appearances: z.number(),
  minutes: z.number(),
  goals: z.number(),
  assists: z.number(),
  yellowCards: z.number(),
  redCards: z.number(),
  ratedGames: z.number(),
  starts: z.number(),
  captainGames: z.number(),
  wins: z.number(),
  scoringGames: z.number(),
  cardFree: z.number(),
  rawElo: z.number().optional(),
  matchIndicators: z.boolean().optional(),
})

export const ExternalRatingSchema = z.object({
  playerId: z.string(),
  elo: z.number(),
  fetchedAt: z.string(),
})

export const PlayerSchema = z.object({
  legend: z.boolean().optional(),
  imageCredit: z.object({ text: z.string(), url: z.string() }).optional(),
  performance: PerformanceSchema.optional(),
  playerElo: ExternalRatingSchema.optional(),
  sportsDbId: z.string().optional(),
  transfermarktId: z.string().optional(),
  transfermarktLastSeason: z.string().optional(),
  _id: z.string(),
  title: z.string(),
  name: z.string(),
  age: z.number(),
  number: z.number(),
  fullName: z.string(),
  currentClub: z.string(),
  image: z.string(),
  caps: z.string(),
  country: z.string(),
  birthCountry: z.string().optional(),
  weight: z.number(),
  height: z.number(),
  status: z.string(),
  position: z.string(),
  preferredFoot: z.string().optional(),
  value: z.string(),
  website: z.string(),
  currency: z.string(),
  highstValue: z.string(),
  otherNation: z.string(),
  elo: z.number(),
  born: z.string(),
  playerAttributes: z.array(AttributeSchema),
  titles: z.array(TitleSchema),
  awards: z.array(AwardSchema),
  transfers: z.array(TransferSchema),
  timestamp: z.coerce.date(),
})

const PlayerReferenceStringSchema = z
  .string()
  .nullish()
  .transform((value) => value ?? "")
  .default("")

const PlayerReferenceNumberSchema = z
  .union([z.number(), z.string(), z.null()])
  .transform((value) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  })
  .default(0)

/**
 * Compact player data embedded in recruitment and Shadow Team responses.
 * Legacy production players may not contain every full profile property, so
 * feature responses validate only the fields their cards actually consume.
 */
export const PlayerReferenceSchema = z.object({
  _id: z.string(),
  name: PlayerReferenceStringSchema,
  fullName: PlayerReferenceStringSchema,
  number: PlayerReferenceNumberSchema,
  currentClub: PlayerReferenceStringSchema,
  image: PlayerReferenceStringSchema,
  country: PlayerReferenceStringSchema,
  position: PlayerReferenceStringSchema,
  elo: PlayerReferenceNumberSchema,
})

export const PositionStatSchema = z.object({
  position: z.string(),
  count: z.number(),
})

export const CountryStatSchema = z.object({
  country: z.string(),
  count: z.number(),
})

export const PlayerStatsSchema = z.object({
  totalPlayers: z.number(),
  averageAge: z.number(),
  averageElo: z.number(),
  positions: z.array(PositionStatSchema),
  topCountries: z.array(CountryStatSchema),
  latestUpdate: z.string().nullable(),
})

export const PlayerHighlightItemSchema = z.object({
  _id: z.string(),
  name: z.string(),
  age: z.number(),
  country: z.string(),
  position: z.string(),
  elo: z.number(),
  image: z.string(),
  currentClub: z.string(),
  value: z.string(),
  currency: z.string(),
})

export const PlayerHighlightsSchema = z.object({
  topEloPlayers: z.array(PlayerHighlightItemSchema),
  youngTalents: z.array(PlayerHighlightItemSchema),
  marketLeaders: z.array(PlayerHighlightItemSchema),
})

export const SimilarPlayerSchema = z.object({
  player: PlayerSchema,
  similarityScore: z.number().min(0).max(100),
  reasons: z.array(z.string()),
})

export const SimilarPlayersResponseSchema = z.object({
  sourcePlayerId: z.string(),
  items: z.array(SimilarPlayerSchema),
})

export const PlayerHistoryEntrySchema = z.object({
  _id: z.string(),
  playerId: z.string(),
  timestamp: z.coerce.date(),
  oldElo: z.number().nullable().optional(),
  newElo: z.number().nullable().optional(),
  eloDelta: z.number().nullable().optional(),
  oldValue: z.string().nullable().optional(),
  newValue: z.string().nullable().optional(),
  valueChanged: z.boolean(),
  oldClub: z.string().nullable().optional(),
  newClub: z.string().nullable().optional(),
  clubChanged: z.boolean(),
})

export const PlayerHistoryAlertSchema = z.object({
  type: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  message: z.string(),
  timestamp: z.coerce.date(),
})

export const PlayerHistoryResponseSchema = z.object({
  history: z.array(PlayerHistoryEntrySchema),
  alerts: z.array(PlayerHistoryAlertSchema),
})

export type AttributeType = z.infer<typeof AttributeSchema>
export type AwardType = z.infer<typeof AwardSchema>
export type TransferType = z.infer<typeof TransferSchema>
export type TitleType = z.infer<typeof TitleSchema>
export type PlayerType = z.infer<typeof PlayerSchema>
export type SearchPlayerType = Omit<PlayerType, "_id"> & { _id?: string }
export type PlayerReferenceType = z.infer<typeof PlayerReferenceSchema>
export type PlayerStatsType = z.infer<typeof PlayerStatsSchema>
export type PlayerHighlightsType = z.infer<typeof PlayerHighlightsSchema>
export type SimilarPlayersResponseType = z.infer<typeof SimilarPlayersResponseSchema>
export type PlayerHistoryResponseType = z.infer<typeof PlayerHistoryResponseSchema>
