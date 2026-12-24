import {Readable} from "node:stream";
import {createReadStream} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {readFile, stat} from "node:fs/promises";
import {promisify} from "node:util";
import {pipeline} from "node:stream/promises";
import {createGunzip, gunzip} from "node:zlib";
import {parse} from "csv-parse";
import {officialWebsite, parseWebsites} from "./player-website";
import {normalizePosition} from "./position";
import {PlayerTypeSchemaWithoutID} from "../modules/players/player.model";
import logger from "../logger/logger";
import {legendsFile, readLegends, type Legend} from "./legends";

export const catalogueSource = "https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz";
export const catalogueFile = () => resolve(process.env.TRANSFERMARKT_FILE || "data/transfermarkt/players.csv.gz");

export {searchText} from "./player-identity";
import {searchText, playerNames, uniqueMatch} from "./player-identity";
import {normalizeDate} from "./utils";
import type {PlayerType} from "../modules/players/player.model";

function readRow(row: Record<string, string>) {
    const name = row.name?.trim();
    if (!name || !/^\d+$/.test(row.player_id)) throw new Error("Missing Transfermarkt ID or player name");
    const fullName = [row.first_name, row.last_name].filter(Boolean).join(" ").trim() || name;
    const image = row.image_url || "";
    return {
        transfermarktId: row.player_id,
        transfermarktLastSeason: row.last_season || "",
        name,
        fullName,
        key: searchText(name),
        fullKey: searchText(fullName),
        surname: searchText(name.split(/\s+/).pop() || ""),
        born: row.date_of_birth?.slice(0, 10) || "",
        country: row.country_of_citizenship || "",
        birthCountry: row.country_of_birth || "",
        currentClub: row.current_club_name || "",
        height: Number(row.height_in_cm) || 0,
        preferredFoot: row.foot || "",
        position: normalizePosition(row.position || row.sub_position),
        caps: row.international_caps || "",
        value: row.market_value_in_eur || "",
        highstValue: row.highest_market_value_in_eur ? row.highest_market_value_in_eur + " €" : "",
        website: "",
        image: /^https:\/\/img\.a\.transfermarkt\.technology\/portrait\/header\//.test(image) ? image : "",
    };
}

type Entry = ReturnType<typeof readRow> & {legend?: Legend};

function legendEntry(legend: Legend): Entry {
    const {transfermarktId, name, fullName, born, country, height, preferredFoot, position, caps} = legend;
    return {
        ...readRow({player_id: transfermarktId, name}),
        ...{fullName, born, country, height, preferredFoot, position, caps, legend},
        fullKey: searchText(fullName),
        image: legend.image ?? "",
    };
}

// World-famous names come first. Other former players follow the current ones.
const isFamous = (entry: Entry) => Number((entry.legend?.popularity ?? 0) >= 60);

// Only suggest spelling variants in search. Profile updates always use match().
function spellingSuggestions(query: string, ranked: Entry[]) {
    const simplify = (name: string) => name.replace(/(.)\1+/gu, "$1");
    const term = simplify(query);
    if (term.length < 5 || term.length > 40) return [];
    const limit = term.length >= 8 ? 2 : 1;
    const costs = new Uint8Array(term.length + 1);
    function distance(key: string) {
        if (key[0] !== term[0] || key.length < term.length - limit) return limit + 1;
        const name = simplify(key);
        if (Math.abs(term.length - name.length) > limit) return limit + 1;
        // Levenshtein distance with a single reusable row and an early exit.
        for (let j = 0; j <= term.length; j++) costs[j] = j;
        for (let i = 1; i <= name.length; i++) {
            let diagonal = costs[0];
            costs[0] = i;
            let min = i;
            for (let j = 1; j <= term.length; j++) {
                const above = costs[j];
                costs[j] = Math.min(above + 1, costs[j - 1] + 1, diagonal + Number(name[i - 1] !== term[j - 1]));
                diagonal = above;
                min = Math.min(min, costs[j]);
            }
            if (min > limit) return limit + 1;
        }
        return costs[term.length];
    }

    const matches: Entry[] = [];
    let best = limit;
    for (const row of ranked) {
        let score = distance(row.surname);
        if (row.key !== row.surname) score = Math.min(score, distance(row.key));
        if (row.fullKey !== row.key) score = Math.min(score, distance(row.fullKey));
        if (score > best) continue;
        if (score < best) matches.length = 0;
        best = score;
        matches.push(row);
    }
    return matches;
}

// Keep the precomputed records serialized. Only parse the selected search results.
async function loadDetails(file: string) {
    const records = new Map<string, string>();
    try {
        const compressed = await readFile(join(dirname(file), "performance.jsonl.gz"));
        const lines = (await promisify(gunzip)(compressed)).toString("utf8").split("\n");
        for (const line of lines) {
            const id = line.match(/^\["(\d+)",/);
            if (id) records.set(id[1], line);
        }
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") logger.warn("Cannot load player performance index");
    }
    return records;
}

function toPlayer(entry: Entry, now: Date, details?: string) {
    const {key, fullKey, surname, legend, ...fields} = entry;
    const today = now.toISOString().slice(0, 10);
    const born = fields.born;
    const age = born
        ? Number(today.slice(0, 4)) - Number(born.slice(0, 4)) - Number(today.slice(5) < born.slice(5))
        : 0;
    const base = {
        ...fields,
        title: fields.name,
        age,
        currency: fields.value ? "€" : "",
        // The existing player schema uses zero or empty values for unavailable fields.
        weight: 0,
        number: 0,
        elo: 0,
        status: "",
        otherNation: "",
        transfers: [],
        titles: [],
        awards: [],
        playerAttributes: [],
        timestamp: now,
    };
    if (legend) {
        return PlayerTypeSchemaWithoutID.parse({
            ...base,
            legend: true,
            age: legend.deceased ? 0 : age,
            status: legend.deceased ? "Deceased" : "",
            transfers: legend.transfers,
            awards: legend.awards,
            imageCredit: legend.imageCredit,
        });
    }
    if (details) {
        try {
            const [, extra] = JSON.parse(details);
            return PlayerTypeSchemaWithoutID.parse({...base, ...extra});
        } catch {
            logger.warn("Invalid player performance record for " + entry.transfermarktId);
        }
    }
    return PlayerTypeSchemaWithoutID.parse(base);
}

export async function readCatalogue(
    file: string,
    stream: Readable = createReadStream(file),
    legends: Legend[] = [],
) {
    const byId = new Map<string, Entry>();
    await pipeline(
        stream,
        createGunzip(),
        parse({
            bom: true,
            skip_empty_lines: true,
            columns: (columns: string[]) => {
                for (const field of [
                    "player_id",
                    "name",
                    "date_of_birth",
                    "current_club_name",
                    "market_value_in_eur",
                ]) {
                    if (!columns.includes(field)) throw new Error("Missing players.csv column: " + field);
                }
                return columns;
            },
        }),
        async (rows) => {
            for await (const row of rows) {
                const entry = readRow(row);
                if (byId.has(entry.transfermarktId)) throw new Error("Duplicate Transfermarkt ID");
                byId.set(entry.transfermarktId, entry);
            }
        },
    );
    if (!byId.size) throw new Error("Empty Transfermarkt catalogue");
    for (const legend of legends) {
        if (!byId.has(legend.transfermarktId)) byId.set(legend.transfermarktId, legendEntry(legend));
    }
    try {
        const raw = await readFile(join(dirname(file), "websites.json"), "utf8");
        const sites = parseWebsites(JSON.parse(raw));
        for (const id of sites.keys()) {
            const entry = byId.get(id);
            if (entry) entry.website = officialWebsite(sites, id, entry.name);
        }
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") logger.warn("Cannot load player websites");
    }
    const details = await loadDetails(file);
    // Legacy linking must see all exact names, even outside the first 25 search results.
    const identities = new Map<string, Entry[]>();
    for (const entry of byId.values()) {
        for (const key of new Set([entry.key, entry.fullKey, entry.born])) {
            if (!key) continue;
            const list = identities.get(key);
            if (list) list.push(entry);
            else identities.set(key, [entry]);
        }
    }
    const ranked = [...byId.values()].sort(
        (a, b) =>
            isFamous(b) - isFamous(a) ||
            Number(b.transfermarktLastSeason) - Number(a.transfermarktLastSeason) ||
            Number(b.value) - Number(a.value) ||
            (b.legend?.popularity ?? 0) - (a.legend?.popularity ?? 0) ||
            a.name.localeCompare(b.name),
    );

    return {
        size: byId.size,
        match(saved: Partial<PlayerType>) {
            if (saved.transfermarktId) {
                const exact = byId.get(saved.transfermarktId);
                return exact && toPlayer(exact, new Date(), details.get(exact.transfermarktId));
            }
            const keys = playerNames(saved).map(searchText);
            const birthday = normalizeDate(saved.born || "");
            if (birthday) keys.push(birthday);
            const candidates = [...new Set(keys.flatMap((key) => identities.get(key) || []))];
            const match = uniqueMatch(saved, candidates);
            return match && toPlayer(match, new Date(), details.get(match.transfermarktId));
        },
        website(id: string) {
            return byId.get(id)?.website || "";
        },
        get(id: string, now = new Date()) {
            const entry = byId.get(id);
            return entry && toPlayer(entry, now, details.get(id));
        },
        search(input: string, now = new Date()) {
            const query = searchText(input);
            if (query.length < 2) return [];
            const parts = input
                .trim()
                .split(/[.\s]+/)
                .map(searchText)
                .filter(Boolean);
            const exact: Entry[] = [],
                prefix: Entry[] = [],
                partial: Entry[] = [];
            const limit = 25;
            for (const row of ranked) {
                if (row.key === query || row.fullKey === query || row.surname === query) {
                    exact.push(row);
                    if (exact.length === limit) break;
                } else if (
                    prefix.length < limit &&
                    (row.surname.startsWith(query) || row.key.startsWith(query) || row.fullKey.startsWith(query))
                ) {
                    prefix.push(row);
                } else if (
                    partial.length < limit &&
                    (row.key.includes(query) ||
                        row.fullKey.includes(query) ||
                        (parts.length > 1 &&
                            parts.every((part) => row.fullKey.includes(part) || row.key.includes(part))))
                ) {
                    partial.push(row);
                }
            }
            const direct = [...exact, ...prefix, ...partial];
            return (direct.length ? direct : spellingSuggestions(query, ranked))
                .slice(0, limit)
                .map((row) => toPlayer(row, now, details.get(row.transfermarktId)));
        },
    };
}

export type Catalogue = Awaited<ReturnType<typeof readCatalogue>>;
let cached: {version: string; data: Promise<Catalogue | undefined>; expires: number} | undefined;

async function downloadCatalogue(file: string) {
    // Deployments without a bundled snapshot can use the same validated table
    // in memory. A name query is never sent to the dataset host.
    const response = await fetch(catalogueSource, {signal: AbortSignal.timeout(10000)});
    if (!response.ok || !response.body) throw new Error("Catalogue HTTP " + response.status);
    return readCatalogue(file, Readable.from(Buffer.from(await response.arrayBuffer())), await readLegends());
}

// Imports replace files atomically. Check their identities before reusing the
// in-memory index, and share one parse across concurrent requests.
export async function getCatalogue() {
    const file = catalogueFile();
    const paths = [file, join(dirname(file), "performance.jsonl.gz"), join(dirname(file), "websites.json"), legendsFile()];
    const stamps = await Promise.all(
        paths.map(async (path) => {
            try {
                const meta = await stat(path, {bigint: true});
                return [meta.ino, meta.mtimeNs, meta.size].join(":");
            } catch {
                return "missing";
            }
        }),
    );
    const version = [file, ...stamps].join("|");
    if (cached?.version !== version || cached.expires < Date.now()) {
        const remote = stamps[0] === "missing" && file === resolve("data/transfermarkt/players.csv.gz");
        const data = (remote ? downloadCatalogue(file) : readLegends().then((legends) => readCatalogue(file, undefined, legends))).catch((error: Error) => {
            if (cached?.data === data) cached.expires = Date.now() + 60_000;
            logger.warn("Transfermarkt catalogue unavailable: " + error.message);
            return undefined;
        });
        cached = {version, data, expires: remote ? Date.now() + 86_400_000 : Infinity};
    }
    return cached.data;
}
