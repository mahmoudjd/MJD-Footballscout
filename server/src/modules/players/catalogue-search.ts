import {clearPlayersCache} from "./players-cache";
import type {AppContext} from "../../context/types";
import {ApiError} from "../../middleware/customErrors";
import {playerWebsite} from "../../scraper/player-website";
import {cachedRating} from "../../scraper/player-elo";
import {playerChanges} from "./player-refresh";
import {getCatalogue, type Catalogue} from "../../scraper/transfermarkt";
import {matchScore, playerNames, uniqueMatch} from "../../scraper/player-identity";
import type {PlayerType} from "./player.model";

type Result = Omit<PlayerType, "_id">;

// Reading a profile never changes MongoDB. Only fill missing fields on older imports.
export function catalogueDetails(saved: PlayerType, hit: Result, refresh = false): Partial<Result> {
    if (!hit.transfermarktId || !matchScore(saved, hit)) return {};
    const external = cachedRating(hit.transfermarktId);
    if (refresh) {
        const changes = playerChanges(saved, external ? {...hit, playerElo: external} : hit);
        if (!saved.transfermarktId) changes.transfermarktId = hit.transfermarktId;
        return changes;
    }
    const fields: Partial<Result> = {};
    const website = playerWebsite(saved.website) || hit.website;
    if (website !== (saved.website || "")) fields.website = website;
    const addAttributes = !saved.playerAttributes?.length;
    if (hit.performance && !saved.performance) {
        const keepRating = !!saved.elo;
        fields.performance = {...hit.performance, matchIndicators: addAttributes && !!hit.performance.matchIndicators};
        if (keepRating) delete fields.performance.rawElo;
        else fields.elo = hit.elo;
    }
    if (hit.number && !saved.number && hit.currentClub === saved.currentClub) fields.number = hit.number;
    if (hit.playerAttributes.length && addAttributes) {
        fields.playerAttributes = hit.playerAttributes;
    }
    if (hit.titles.length && !saved.titles?.length) fields.titles = hit.titles;
    if (hit.awards.length && !saved.awards?.length) fields.awards = hit.awards;
    if (hit.transfers.length && !saved.transfers?.length) fields.transfers = hit.transfers;
    if (external && (!saved.playerElo || external.fetchedAt > saved.playerElo.fetchedAt)) fields.playerElo = external;
    return fields;
}

export function profileDetails(saved: PlayerType, catalogue: Catalogue | undefined, refresh = false) {
    const hit = catalogue?.match(saved);
    if (hit === null) return null;
    if (hit) return catalogueDetails(saved, hit, refresh);
}

export async function resolveSavedPlayers(context: AppContext, hits: Result[], catalogue?: Catalogue) {
    if (!hits.length) return [];
    const ids = hits.flatMap((p) => (p.transfermarktId ? [p.transfermarktId] : []));
    const names = [...new Set(hits.flatMap(playerNames))];
    const saved = await context.players
        .find(
            {
                $or: [
                    {transfermarktId: {$in: ids}},
                    {sportsDbId: {$in: hits.flatMap((p) => (p.sportsDbId ? [p.sportsDbId] : []))}},
                    {fullName: {$in: names}},
                    {name: {$in: names}},
                    {title: {$in: names}},
                ],
            },
            {collation: {locale: "en", strength: 1}},
        )
        .toArray();

    const legacy = new Map<PlayerType, Result | undefined>();
    for (const player of saved) {
        if (!player.transfermarktId && catalogue) legacy.set(player, catalogue.match(player) ?? undefined);
    }
    return hits.map((hit) => {
        const match =
            (hit.transfermarktId && saved.find((p) => p.transfermarktId === hit.transfermarktId)) ||
            (hit.sportsDbId && saved.find((p) => p.sportsDbId === hit.sportsDbId)) ||
            uniqueMatch(
                hit,
                saved.filter(
                    (p) => !hit.transfermarktId || !catalogue || legacy.get(p)?.transfermarktId === hit.transfermarktId,
                ),
            );
        if (!match) return hit;
        const extra = catalogueDetails(match, hit);
        if (!hit.transfermarktId && match.website) extra.website = playerWebsite(match.website) || hit.website;
        return Object.keys(extra).length ? {...match, ...extra} : match;
    });
}

export async function searchCatalogue(context: AppContext, name: string) {
    const catalogue = await getCatalogue();
    return resolveSavedPlayers(context, catalogue?.search(name) ?? [], catalogue);
}

export async function saveCataloguePlayer(context: AppContext, id: unknown) {
    if (typeof id !== "string" || !/^\d+$/.test(id)) throw new ApiError(400, "Invalid Transfermarkt ID");
    const catalogue = await getCatalogue();
    if (!catalogue) throw new ApiError(503, "Player catalogue unavailable");
    // Rebuild the selected record from local data. Browser fields can be stale or edited.
    const hit = catalogue.get(id);
    if (!hit) throw new ApiError(404, "Player no longer in catalogue");
    const external = cachedRating(id);
    if (external) hit.playerElo = external;
    const [existing] = await resolveSavedPlayers(context, [hit], catalogue);
    if ("_id" in existing) return existing;

    // The unique partial index also protects concurrent saves from two different clients.
    const saved = await context.players.findOneAndUpdate(
        {transfermarktId: id},
        {$setOnInsert: hit},
        {upsert: true, returnDocument: "after"},
    );
    clearPlayersCache(context);
    return saved;
}
