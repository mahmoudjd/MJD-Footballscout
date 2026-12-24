import {resolveSavedPlayers} from "./catalogue-search";
import {type PlayerType} from "./player.model";
import {AppContext} from "../../context/types";
import {ObjectId} from "mongodb";
import {extractPlayerData, scrapersEnabled} from "../../scraper/scrapingData";
import {isApiFootballConfigured} from "../../scraper/extractApiFootball";
import {playerNames, searchText, matchScore} from "../../scraper/player-identity";
import {searchSportsDb} from "../../scraper/sports-db";
import logger from "../../logger/logger";
import {ApiError} from "../../middleware/customErrors";
import {getCatalogue} from "../../scraper/transfermarkt";

// Submitted searches combine saved profiles and catalogue results. Web calls
// are deliberately kept out of the type-ahead endpoint.
export async function searchPlayers(context: AppContext, name: string) {
    const term = name.trim();
    const key = searchText(term);
    if (key.length < 2) return [];
    const exact = (player: Partial<PlayerType>) => playerNames(player).some((alias) => searchText(alias) === key);
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(escaped, "i");
    const [local, catalogue] = await Promise.all([
        context.players.find({$or: [{name: pattern}, {fullName: pattern}, {title: pattern}]}, {limit: 25}).toArray(),
        getCatalogue(),
    ]);
    const hits = catalogue?.search(term) ?? [];
    const results: Array<Omit<PlayerType, "_id"> & {_id?: ObjectId}> = await resolveSavedPlayers(context, hits, catalogue);
    for (const row of local) {
        if (!playerNames(row).some((alias) => searchText(alias).includes(key))) continue;
        if (!results.some((p) => p._id && String(p._id) === String(row._id))) results.push(row);
    }
    // A direct catalogue match needs no web quota. Partial or suggested spellings
    // can still be improved by an exact result from another source.
    const direct = hits.some((p) => exact(p) || searchText(p.name.split(/\s+/).pop() || "") === key);
    if (!direct && !results.some(exact)) {
        const [sports, alternative] = await Promise.allSettled([
            searchSportsDb(term),
            isApiFootballConfigured() || scrapersEnabled() ? extractPlayerData(term) : Promise.resolve([]),
        ]);
        if (sports.status === "rejected") logger.warn("TheSportsDB unavailable during player search");
        const online = [
            ...(alternative.status === "fulfilled" ? alternative.value : []),
            ...(sports.status === "fulfilled" ? sports.value : []),
        ];
        for (const player of await resolveSavedPlayers(context, online)) {
            if (results.some((p) => matchScore(p, player) > 0)) continue;
            results.push(player);
        }
        // An empty search in a healthy catalogue is a valid result, even if a web provider failed.
        if (!catalogue && !results.length && sports.status === "rejected") {
            throw new ApiError(503, "Online player search unavailable");
        }
    }
    return results.sort((a, b) => Number(exact(b)) - Number(exact(a)));
}
