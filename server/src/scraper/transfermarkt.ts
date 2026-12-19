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

export const catalogueFile = () => resolve(process.env.TRANSFERMARKT_FILE || "data/transfermarkt/players.csv.gz");

export function searchText(value: string) {
    return value
        .normalize("NFKD")
        .toLowerCase()
        .replace(/\p{M}/gu, "")
        .replace(/ø/g, "o")
        .replace(/ł/g, "l")
        .replace(/ß/g, "ss")
        .replace(/đ/g, "d")
        .replace(/ı/g, "i")
        .replace(/[^\p{L}\p{N}]+/gu, "");
}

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

type Entry = ReturnType<typeof readRow>;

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
    const {key, fullKey, surname, ...fields} = entry;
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

export async function readCatalogue(file: string) {
    const byId = new Map<string, Entry>();
    await pipeline(
        createReadStream(file),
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
    const ranked = [...byId.values()].sort(
        (a, b) =>
            Number(b.transfermarktLastSeason) - Number(a.transfermarktLastSeason) ||
            Number(b.value) - Number(a.value) ||
            a.name.localeCompare(b.name),
    );

    return {
        size: byId.size,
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
                } else if (partial.length < limit && (row.key.includes(query) || row.fullKey.includes(query))) {
                    partial.push(row);
                }
            }
            return [...exact, ...prefix, ...partial]
                .slice(0, limit)
                .map((row) => toPlayer(row, now, details.get(row.transfermarktId)));
        },
    };
}

export type Catalogue = Awaited<ReturnType<typeof readCatalogue>>;
let cached: {version: string; data: Promise<Catalogue | undefined>} | undefined;

// Imports replace files atomically. Check their identities before reusing the
// in-memory index, and share one parse across concurrent requests.
export async function getCatalogue() {
    const file = catalogueFile();
    const paths = [file, join(dirname(file),"performance.jsonl.gz"), join(dirname(file),"websites.json")];
    const stamps = await Promise.all(paths.map(async path=>{
        try {
            const meta = await stat(path,{bigint:true});
            return [meta.ino, meta.mtimeNs, meta.size].join(":");
        } catch {
            return "missing";
        }
    }));
    const version = [file,...stamps].join("|");
    if (cached?.version !== version) {
        const data = readCatalogue(file).catch((error:Error)=>{
            logger.warn("Transfermarkt catalogue unavailable: " + error.message);
            return undefined;
        });
        cached = {version,data};
    }
    return cached.data;
}
