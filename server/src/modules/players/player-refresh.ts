import {isDeepStrictEqual} from "node:util";
import {normalizePosition} from "../../scraper/position";
import {playerWebsite} from "../../scraper/player-website";
import type {PlayerType} from "./player.model";

type Source = Omit<PlayerType, "_id">;

// A provider may only cover part of the player's career. Update matching rows
// and keep records from competitions or seasons absent from this response.
function mergeRows<T extends object>(saved: T[] = [], incoming: T[], key: (row: T) => string) {
    const rows = [...saved];
    const indexes = new Map(rows.map((row, index) => [key(row), index]));
    for (const row of incoming) {
        const id = key(row);
        if (!id) continue;
        const values = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== "" && v != null));
        const index = indexes.get(id);
        if (index === undefined) {
            indexes.set(id, rows.length);
            rows.push(row);
        } else {
            rows[index] = {...rows[index], ...values};
        }
    }
    return rows;
}

// Only provider-owned fields are writable. Never copy IDs, timestamps or
// application-specific properties from an external response.
export function playerChanges(saved: PlayerType, source: Source): Partial<Source> {
    const changes: Partial<Source> = {};
    function set<K extends keyof Source>(field: K, value: Source[K]) {
        if (value == null || (typeof value === "string" && !value.trim())) return;
        if (typeof value === "number" && (!Number.isFinite(value) || value <= 0)) return;
        if (!isDeepStrictEqual(saved[field], value)) changes[field] = value;
    }

    const olderSeason =
        !!saved.transfermarktLastSeason &&
        !!source.transfermarktId &&
        (!source.transfermarktLastSeason ||
            Number(source.transfermarktLastSeason) < Number(saved.transfermarktLastSeason));
    const olderStats = !!saved.performance && !!source.performance && source.performance.asOf < saved.performance.asOf;
    if (!olderSeason) {
        for (const key of [
            "name",
            "title",
            "fullName",
            "age",
            "born",
            "currentClub",
            "country",
            "birthCountry",
            "otherNation",
            "height",
            "weight",
            "preferredFoot",
            "image",
            "status",
            "caps",
            "highstValue",
            "transfermarktLastSeason",
        ] as const) {
            set(key, source[key]);
        }
        if (source.legend) set("legend", true);
        if (source.image) set("imageCredit", source.imageCredit);
        set("position", normalizePosition(source.position));
        if (source.value?.trim() && source.value.trim() !== "0") {
            set("value", source.value);
            set("currency", source.currency);
        }
        if (!olderStats) set("number", source.number);
    }
    const website = playerWebsite(source.website);
    if (website) set("website", website);
    else if (saved.website && !playerWebsite(saved.website)) changes.website = "";

    const external = source.playerElo;
    if (
        external &&
        (!saved.playerElo ||
            (external.fetchedAt > saved.playerElo.fetchedAt &&
                (external.playerId !== saved.playerElo.playerId || external.elo !== saved.playerElo.elo)))
    ) {
        set("playerElo", external);
    }
    if (olderSeason || olderStats) return changes;

    const keepCustomAttributes =
        source.performance?.matchIndicators && saved.playerAttributes?.length && !saved.performance?.matchIndicators;
    if (source.performance) {
        const performance = {...source.performance};
        if (keepCustomAttributes) performance.matchIndicators = false;
        // An existing score from another provider must retain its original scale.
        if (saved.elo && !saved.performance?.rawElo) delete performance.rawElo;
        if (performance.rawElo) set("elo", source.elo);
        // Keep a complete rating and its sample together if the new sample is insufficient.
        if (performance.rawElo || !saved.performance?.rawElo) set("performance", performance);
    } else if (!saved.performance?.rawElo) {
        set("elo", source.elo);
    }
    if (!keepCustomAttributes && source.playerAttributes?.length) {
        set(
            "playerAttributes",
            mergeRows(saved.playerAttributes, source.playerAttributes, (row) => row.name),
        );
    }
    for (const key of ["titles", "awards"] as const) {
        if (source[key]?.length)
            set(
                key,
                mergeRows(saved[key], source[key], (row) => row.name),
            );
    }
    if (source.transfers?.length && !isDeepStrictEqual(saved.transfers, source.transfers)) {
        const transfers = mergeRows(saved.transfers, source.transfers, (row) => JSON.stringify([row.season, row.team]));
        if (
            transfers.length > (saved.transfers?.length ?? 0) &&
            transfers.every((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.season))
        ) {
            transfers.sort((a, b) => b.season.localeCompare(a.season));
        }
        set("transfers", transfers);
    }
    return changes;
}
