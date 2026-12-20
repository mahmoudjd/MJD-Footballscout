import {z} from "zod";
import type {PlayerType} from "../modules/players/player.model";
import {mapPlayer} from "./extractApiFootball";
import {searchText} from "./player-identity";
import {normalizeDate} from "./utils";

type Result = Omit<PlayerType, "_id">;
const player = z.object({
    idPlayer: z.string().regex(/^\d+$/),
    strPlayer: z.string().trim().min(1),
    strSport: z.literal("Soccer"),
    strTeam: z.string().nullish(),
    strNationality: z.string().nullish(),
    strPosition: z.string().nullish(),
    strStatus: z.string().nullish(),
    dateBorn: z.string().nullish(),
});

export function sportsProfiles(payload: unknown, now = new Date()): Result[] {
    const rows = z.object({player: z.array(z.unknown()).nullable()}).parse(payload).player ?? [];
    const output = new Map<string, Result>();
    for (const row of rows.slice(0, 20)) {
        const parsed = player.safeParse(row);
        if (!parsed.success) continue;
        const p = parsed.data;
        const born = normalizeDate(p.dateBorn || "");
        const today = now.toISOString().slice(0, 10);
        const age =
            born && born < today && p.strStatus !== "Deceased"
                ? Number(today.slice(0, 4)) - Number(born.slice(0, 4)) - Number(today.slice(5) < born.slice(5))
                : 0;
        const result = mapPlayer(
            {
                name: p.strPlayer,
                age,
                birth: {date: born || ""},
                nationality: p.strNationality || "",
                position: p.strPosition || "",
            },
            [],
            [],
        );
        if (!result) continue;
        const club = p.strTeam?.trim() || "";
        output.set(p.idPlayer, {
            ...result,
            sportsDbId: p.idPlayer,
            currentClub: club.startsWith("_") ? "" : club,
            status: p.strStatus || "",
        });
    }
    return [...output.values()];
}

const cache = new Map<string, {expires: number; data: Promise<Result[]>}>();
export async function searchSportsDb(name: string) {
    const term = name.trim().replace(/\s+/g, "_");
    const key = searchText(term);
    if (key.length < 2) return [];
    const now = Date.now();
    const previous = cache.get(key);
    if (previous && previous.expires > now) return previous.data;
    const url = new URL("https://www.thesportsdb.com/api/v1/json/123/searchplayers.php");
    url.searchParams.set("p", term);
    const data = fetch(url, {signal: AbortSignal.timeout(4500)}).then(async (response) => {
        if (!response.ok) throw new Error("TheSportsDB HTTP " + response.status);
        return sportsProfiles(await response.json());
    });
    cache.set(key, {data, expires: now + 15 * 60_000});
    for (const [k, v] of cache) if (v.expires <= now || cache.size > 200) cache.delete(k);
    try {
        return await data;
    } catch (error) {
        cache.delete(key);
        throw error;
    }
}
