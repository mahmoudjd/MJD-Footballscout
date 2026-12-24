import {profileDetails} from "./catalogue-search";
import {playerChanges} from "./player-refresh";
import {type PlayerType} from "./player.model";
import {clearPlayersCache} from "./players-cache";
import {AppContext} from "../../context/types";
import {ObjectId} from "mongodb";
import {extractPlayerData} from "../../scraper/scrapingData";
import {playerNames, uniqueMatch} from "../../scraper/player-identity";
import {searchSportsDb} from "../../scraper/sports-db";
import logger from "../../logger/logger";
import {ApiError} from "../../middleware/customErrors";
import {getCatalogue, type Catalogue} from "../../scraper/transfermarkt";
import {playerWebsite} from "../../scraper/player-website";

function normalizeOptionalString(value: unknown): string | null {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    }
    const asString = String(value).trim();
    return asString.length > 0 ? asString : null;
}

async function persistPlayerHistoryIfChanged(context: AppContext, oldPlayer: any, newPlayer: any) {
    const oldElo = typeof oldPlayer?.elo === "number" ? oldPlayer.elo : null;
    const newElo = typeof newPlayer?.elo === "number" ? newPlayer.elo : null;
    const eloDelta = oldElo !== null && newElo !== null ? newElo - oldElo : null;
    const eloChanged = eloDelta !== null && eloDelta !== 0;

    const oldValue = normalizeOptionalString(oldPlayer?.value);
    const newValue = normalizeOptionalString(newPlayer?.value);
    const valueChanged = oldValue !== newValue;

    const oldClub = normalizeOptionalString(oldPlayer?.currentClub);
    const newClub = normalizeOptionalString(newPlayer?.currentClub);
    const clubChanged = oldClub !== newClub;

    if (!eloChanged && !valueChanged && !clubChanged) {
        return;
    }

    await context.playerHistories.insertOne({
        playerId: String(oldPlayer?._id || newPlayer?._id || ""),
        timestamp: new Date(),
        oldElo,
        newElo,
        eloDelta,
        oldValue,
        newValue,
        valueChanged,
        oldClub,
        newClub,
        clubChanged,
    } as any);
}

// Profiles with a provider ID must never fall back to another player by name.
async function refreshFields(saved: PlayerType, catalogue: Catalogue | undefined) {
    const details = profileDetails(saved, catalogue, true);
    if (details !== undefined || saved.transfermarktId) return details;
    const names = playerNames(saved).sort((a, b) => b.length - a.length);
    for (const term of names.slice(0, 2)) {
        const online = await searchSportsDb(term).catch(() => []);
        const match = uniqueMatch(saved, online);
        if (match)
            return {
                ...playerChanges(saved, match),
                ...(!saved.sportsDbId && match.sportsDbId ? {sportsDbId: match.sportsDbId} : {}),
            };
        if (saved.sportsDbId || match === null) return;
        const alternative = uniqueMatch(saved, await extractPlayerData(term));
        if (alternative) return playerChanges(saved, alternative);
        if (alternative === null) return;
    }
}

type UpdateStatus = "updated" | "unchanged" | "unavailable";
type UpdateResult = PlayerType & {updateStatus: UpdateStatus};

async function refreshPlayer(context: AppContext, id: ObjectId, catalogue: Catalogue | undefined): Promise<UpdateResult | null> {
    const saved = await context.players.findOne({_id:id});
    if (!saved) return null;
    const fields = await refreshFields(saved,catalogue);
    if (!fields || !Object.keys(fields).length) {
        return {...saved, website: playerWebsite(saved.website), updateStatus: fields ? "unchanged" : "unavailable"};
    }

    // A concurrent refresh might have committed while we waited for the source.
    // Avoid overwriting that result or inserting the same history entry twice.
    const updated = await context.players.findOneAndUpdate(
        {_id:id, timestamp:saved.timestamp ?? null}, // null matches a missing or null field
        {$set:{...fields, timestamp:new Date()}},
        {returnDocument:"after"},
    );
    clearPlayersCache(context);
    if (!updated) {
        const latest = await context.players.findOne({_id:id});
        if (!latest) return null;
        throw new ApiError(409,"Player changed during refresh. Please retry.");
    }
    await persistPlayerHistoryIfChanged(context,saved,updated);
    return {...updated,updateStatus:"updated"};
}

export async function updatePlayerFromWebSites(context: AppContext, playerId: string) {
    if (!ObjectId.isValid(playerId)) throw new ApiError(400,"Invalid player id");
    return refreshPlayer(context, new ObjectId(playerId), await getCatalogue());
}

export async function updateAllPlayers(context: AppContext) {
    const ids = await context.players.find({}, {projection:{_id:1}}).toArray();
    const catalogue = await getCatalogue();
    const configured = Number(process.env.UPDATE_ALL_PLAYERS_CONCURRENCY || 5);
    const concurrency = Number.isFinite(configured) && configured >= 1 ? Math.min(Math.floor(configured),20) : 5;
    const counts = {updated:0, unchanged:0, unavailable:0, failed:0};
    const players: PlayerType[] = [];

    for (let index = 0; index < ids.length; index += concurrency) {
        const batch = ids.slice(index,index+concurrency);
        const results = await Promise.all(batch.map(async ({_id})=>{
            try {
                const result = await refreshPlayer(context,_id,catalogue);
                if (!result) {
                    counts.unavailable++;
                    return;
                }
                const {updateStatus,...player} = result;
                counts[updateStatus]++;
                if (updateStatus === "updated") return player;
            } catch (error) {
                counts.failed++;
                logger.error("Error updating player " + _id, error);
            }
        }));
        for (const player of results) if (player) players.push(player);
    }

    const message = [counts.updated + " updated", counts.unchanged + " unchanged",
        counts.unavailable + " unavailable", counts.failed + " failed"].join(" · ");
    return {message,counts,players};
}
