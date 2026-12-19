import type {AppContext} from "../../context/types";
import {ApiError} from "../../middleware/customErrors";
import {playerWebsite} from "../../scraper/player-website";
import {cachedRating} from "../../scraper/player-elo";
import {playerChanges} from "./player-refresh";
import {getCatalogue, type Catalogue} from "../../scraper/transfermarkt";
import {normalizeDate} from "../../scraper/utils";
import type {PlayerType} from "./player.model";

type Result = Omit<PlayerType, "_id">;

// Older profiles have no provider ID. Never identify namesakes by display name alone.
function sameLegacyPlayer(hit: Result, saved: PlayerType) {
    if (hit.transfermarktId && saved.transfermarktId) return false;
    const birthday = normalizeDate(hit.born || "");
    return (
        !!birthday &&
        birthday === normalizeDate(saved.born || "") &&
        (saved.fullName === hit.fullName || saved.name === hit.name) &&
        (!saved.country || !hit.country || saved.country === hit.country)
    );
}

// Reading a profile never changes MongoDB. Only fill missing fields on older imports.
export function catalogueDetails(saved: PlayerType, hit: Result, refresh = false): Partial<Result> {
    if (!hit.transfermarktId || (saved.transfermarktId !== hit.transfermarktId && !sameLegacyPlayer(hit, saved)))
        return {};
    const external = cachedRating(hit.transfermarktId);
    if (refresh) return playerChanges(saved, external ? {...hit, playerElo:external} : hit);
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
    if (!catalogue) return;
    if (saved.transfermarktId) {
        const hit = catalogue.get(saved.transfermarktId);
        if (hit) return catalogueDetails(saved, hit, refresh);
        return;
    }
    if (!saved.name || !normalizeDate(saved.born || "")) return;
    const matches = catalogue.search(saved.name).filter(hit=>sameLegacyPlayer(hit,saved));
    if (matches.length === 1) return catalogueDetails(saved, matches[0], refresh);
}

export async function resolveSavedPlayers(context: AppContext, hits: Result[]) {
    if (!hits.length) return [];
    const ids = hits.flatMap((p) => (p.transfermarktId ? [p.transfermarktId] : []));
    const saved = await context.players
        .find({
            $or: [
                {transfermarktId: {$in: ids}},
                {fullName: {$in: hits.map((p) => p.fullName)}},
                {name: {$in: hits.map((p) => p.name)}},
            ],
        })
        .toArray();

    return hits.map((hit) => {
        const match =
            (hit.transfermarktId && saved.find((p) => p.transfermarktId === hit.transfermarktId)) ||
            saved.find((p) => sameLegacyPlayer(hit, p));
        if (!match) return hit;
        const extra = catalogueDetails(match, hit);
        if (!hit.transfermarktId && match.website) extra.website = playerWebsite(match.website) || hit.website;
        return Object.keys(extra).length ? {...match, ...extra} : match;
    });
}

export async function searchCatalogue(context: AppContext, name: string) {
    const catalogue = await getCatalogue();
    return resolveSavedPlayers(context, catalogue?.search(name) ?? []);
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
    const [existing] = await resolveSavedPlayers(context, [hit]);
    if ("_id" in existing) return existing;

    // The unique partial index also protects concurrent saves from two different clients.
    return context.players.findOneAndUpdate(
        {transfermarktId: id},
        {$setOnInsert: hit},
        {upsert: true, returnDocument: "after"},
    );
}
