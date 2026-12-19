import {z} from "zod";
import {normalizePosition} from "./position";
import {searchText} from "./transfermarkt";
import type {PlayerType} from "../modules/players/player.model";
import logger from "../logger/logger";

const ratings = z.array(
    z.object({
        player_id: z.union([z.string(), z.number()]).transform(String),
        player_name: z.string(),
        current_team: z.string().nullish(),
        position: z.string().nullish(),
        elo: z.number().positive().finite(),
    }),
);

type Row = z.infer<typeof ratings>[number];
type Profile = Omit<PlayerType, "_id">;
type Rating = NonNullable<Profile["playerElo"]>;

function club(value: string) {
    return searchText(value.replace(/\b(fc|cf|afc|sc|ac|club|football)\b/gi, ""));
}

export function matchRating(player: Profile, rows: Row[], fetchedAt = new Date().toISOString()): Rating | undefined {
    const team = club(player.currentClub || "");
    if (!team || !player.position) return;
    const matches = rows.filter(
        (row) =>
            searchText(row.player_name) === searchText(player.name) &&
            club(row.current_team ?? "") === team &&
            normalizePosition(row.position) === player.position,
    );
    if (matches.length !== 1) return;
    return {playerId: matches[0].player_id, elo: matches[0].elo, fetchedAt};
}

const byQuery = new Map<string, {expires: number; fetchedAt: string; request: Promise<Row[]>}>();
const byId = new Map<string, Rating>();
const day = 86_400_000;

export function cachedRating(id: string) {
    const value = byId.get(id);
    return value && Date.now() - Date.parse(value.fetchedAt) < day ? value : undefined;
}

// Only explicit, authenticated searches can use the optional account quota.
export async function addPlayerElo<T extends Profile>(query: string, players: T[]): Promise<T[]> {
    const key = process.env.PLAYERELO_API_KEY;
    if (!key || !players.some((p) => p.transfermarktId) || query.length < 3) return players;
    const term = query.trim().toLowerCase();
    const now = Date.now();
    let cached = byQuery.get(term);
    if (!cached || cached.expires < now) {
        const params = new URLSearchParams({search: query, limit: "100"});
        const request = fetch("https://data-api.playerelo.football/v1/players?" + params, {
            headers: {Authorization: "Bearer " + key},
            signal: AbortSignal.timeout(3500),
        })
            .then(async (response) => {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return ratings.parse(await response.json());
            })
            .catch(() => {
                logger.warn("PlayerElo unavailable. Keeping local ratings.");
                const failed = byQuery.get(term);
                if (failed) failed.expires = Date.now() + 60_000;
                return [];
            });
        cached = {request, expires: now + day, fetchedAt: new Date(now).toISOString()};
        byQuery.set(term, cached);
        for (const [k, v] of byQuery) if (v.expires < now || byQuery.size > 500) byQuery.delete(k);
    }
    const {request, fetchedAt} = cached;
    const rows = await request;
    const matches = players.map((p) => (p.transfermarktId ? matchRating(p, rows, fetchedAt) : undefined));
    return players.map((player, index) => {
        if (!player.transfermarktId) return player;
        const rating = matches[index];
        if (!rating) return player;
        // Ambiguous catalogue names must not share a single provider rating.
        if (matches.filter((p) => p?.playerId === rating.playerId).length !== 1) return player;
        byId.set(player.transfermarktId, rating);
        return {...player, playerElo: rating};
    });
}
