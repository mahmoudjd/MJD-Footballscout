import {z} from "zod";
import {playerWebsite} from "../../scraper/player-website";
import {ObjectIdSchema} from "./object-id.schema";

/**
 * Drops the per-player history arrays. Only the profile endpoint (/players/:id)
 * renders them; list, filter, compare and similarity views never do.
 */
export const PLAYER_LIST_PROJECTION = {transfers: 0, titles: 0, awards: 0, playerAttributes: 0} as const;

export const AttributeSchema = z.object({
    name: z.string(),
    value: z.string(),
});

export const TitleSchema = z.object({
    number: z.string(),
    name: z.string(),
});

export const AwardSchema = z.object({
    number: z.string(),
    name: z.string(),
});

export const TransferSchema = z.object({
    season: z.string(),
    team: z.string(),
    amount: z.string(),
});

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
});

export const ExternalRatingSchema = z.object({
    playerId: z.string(),
    elo: z.number(),
    fetchedAt: z.string(),
});

/** Photos from Wikimedia Commons must name their author and licence. */
export const ImageCreditSchema = z.object({
    text: z.string(),
    url: z.string().startsWith("https://commons.wikimedia.org/"),
});

export const BasePlayerSchema = z.object({
    legend: z.boolean().optional(),
    imageCredit: ImageCreditSchema.optional(),
    performance: PerformanceSchema.optional(),
    playerElo: ExternalRatingSchema.optional(),
    sportsDbId: z.string().regex(/^\d+$/).optional(),
    transfermarktId: z.string().regex(/^\d+$/).optional(),
    transfermarktLastSeason: z.string().optional(),
    name: z.string(),
    fullName: z.string(),
    age: z.number().min(0),
    number: z.number().min(0),
    currentClub: z.string(),
    image: z.string().optional(),
    caps: z.string(),
    country: z.string(),
    birthCountry: z.string().optional(),
    weight: z.number().min(0),
    height: z.number().min(0),
    position: z.string(),
    preferredFoot: z.string().optional(),
    value: z.string(),
    currency: z.string(),
    highstValue: z.string(),
    elo: z.number().min(0),
    born: z.string(),
    title: z.string(),
    status: z.string(),
    otherNation: z.string(),
    website: z.string().transform(playerWebsite),
    playerAttributes: z.array(AttributeSchema),
});

export const PlayerTypeSchemaWithoutID = BasePlayerSchema.extend({
    titles: z.array(TitleSchema),
    awards: z.array(AwardSchema),
    transfers: z.array(TransferSchema),
    timestamp: z.date(),
});

export const PlayerTypeSchema = ObjectIdSchema.merge(PlayerTypeSchemaWithoutID);

export type PlayerType = z.infer<typeof PlayerTypeSchema>;
export type Attribute = z.infer<typeof AttributeSchema>;
export type Title = z.infer<typeof TitleSchema>;
export type Award = z.infer<typeof AwardSchema>;
export type Transfer = z.infer<typeof TransferSchema>;
