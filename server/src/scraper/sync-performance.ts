import {createReadStream, createWriteStream} from "node:fs";
import {mkdir, readFile, rename, rm, writeFile} from "node:fs/promises";
import {dirname, join} from "node:path";
import {pipeline} from "node:stream/promises";
import {createGunzip, createGzip} from "node:zlib";
import {parse} from "csv-parse";
import {z} from "zod";
import {catalogueFile} from "./transfermarkt";
import {PerformanceBuilder, type Row} from "./performance";

const directory = dirname(catalogueFile());
const offline = process.argv.includes("--offline");
const awardsQuery = `SELECT DISTINCT ?id ?label ?date WHERE {
  VALUES ?a { wd:Q166177 wd:Q2291862 wd:Q260117 wd:Q182529 wd:Q233454 wd:Q729513 wd:Q621867 wd:Q1188692 wd:Q890790 wd:Q1750244 wd:Q1146578 wd:Q2044044 wd:Q3304673 wd:Q1808491 wd:Q645468 wd:Q1049896 wd:Q373232 wd:Q554495 wd:Q2986505 wd:Q311830 wd:Q57083219 wd:Q28156245 wd:Q6084897 }
  ?s ps:P166 ?a .
  ?player p:P166 ?s ; wdt:P2446 ?id .
  ?a rdfs:label ?label . FILTER(LANG(?label)="en")
  OPTIONAL { ?s pq:P585 ?date }
}`;

async function download(url: string, file: string) {
    if (offline) return;
    const temp = file + "." + process.pid + ".tmp";
    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(120000),
            headers: {
                "User-Agent": "MJD-FootballScout/1.0 (football data import; github.com/mahmoudjd/MJD-Footballscout)",
            },
        });
        if (!response.ok || !response.body) throw new Error("Download failed: HTTP " + response.status);
        await pipeline(response.body, createWriteStream(temp));
        await rename(temp, file);
    } finally {
        await rm(temp, {force: true});
    }
}

async function table(name: string, fields: string[], consume: (row: Row) => void) {
    const file = join(directory, name + ".csv.gz");
    await download("https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/" + name + ".csv.gz", file);
    let count = 0;
    await pipeline(
        createReadStream(file),
        createGunzip(),
        parse({
            bom: true,
            skip_empty_lines: true,
            columns: (columns: string[]) => {
                for (const field of fields) if (!columns.includes(field)) throw new Error(name + ": missing " + field);
                return columns;
            },
        }),
        async (rows) => {
            for await (const row of rows) {
                consume(row);
                count++;
            }
        },
    );
    if (!count) throw new Error("Empty " + name);
    console.log(name, count);
}

async function readAwards(builder: PerformanceBuilder) {
    const file = join(directory, "awards.json");
    const params = new URLSearchParams({format: "json", query: awardsQuery});
    if (!offline) {
        try {
            const response = await fetch("https://query.wikidata.org/sparql?" + params, {
                signal: AbortSignal.timeout(75000),
                headers: {
                    "User-Agent":
                        "MJD-FootballScout/1.0 (football data import; github.com/mahmoudjd/MJD-Footballscout)",
                },
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const json = await response.text();
            if (!JSON.parse(json).results?.bindings?.length) throw new Error("No Wikidata awards");
            await writeFile(file, json);
        } catch (e) {
            console.warn("Wikidata unavailable, using local awards if present", e);
        }
    }
    const raw = await readFile(file, "utf8").catch((err: NodeJS.ErrnoException) => {
        if (err.code !== "ENOENT") throw err;
        return undefined;
    });
    if (!raw) return;
    const field = z.object({value: z.string()});
    const rows = z
        .array(z.object({id: field, label: field, date: field.optional()}))
        .parse(JSON.parse(raw).results.bindings);
    const awards = new Map<string, {id: string; label: string; dates: Set<string>}>();
    for (const {id, label, date} of rows) {
        const key = id.value + ":" + label.value;
        const entry = awards.get(key) ?? {id: id.value, label: label.value, dates: new Set<string>()};
        if (date) entry.dates.add(date.value);
        awards.set(key, entry);
    }
    for (const award of awards.values()) builder.award(award.id, award.label, award.dates.size || 1);
    console.log("Wikidata awards", awards.size);
}

async function sync() {
    await mkdir(directory, {recursive: true});
    const builder = new PerformanceBuilder();
    await pipeline(
        createReadStream(catalogueFile()),
        createGunzip(),
        parse({columns: true, bom: true}),
        async (rows) => {
            for await (const row of rows) builder.player(row);
        },
    );
    await table("competitions", ["competition_id", "name"], (row) => builder.competition(row));
    await table(
        "games",
        [
            "game_id",
            "date",
            "home_club_goals",
            "away_club_goals",
            "competition_id",
            "round",
            "home_club_id",
            "away_club_id",
            "season",
            "home_club_position",
            "away_club_position",
        ],
        (row) => builder.game(row),
    );
    await table(
        "appearances",
        ["game_id", "player_id", "player_club_id", "minutes_played", "goals", "assists", "yellow_cards", "red_cards"],
        (row) => builder.appearance(row),
    );
    await table("game_lineups", ["game_id", "player_id", "club_id", "number", "team_captain", "type"], (row) =>
        builder.lineup(row),
    );
    await table("transfers", ["player_id", "transfer_date", "transfer_fee", "to_club_name"], (row) =>
        builder.transfer(row),
    );
    await readAwards(builder);
    const target = join(directory, "performance.jsonl.gz");
    const temp = target + "." + process.pid + ".tmp";
    try {
        let rated = 0;
        await pipeline(
            async function* () {
                for (const [id, details] of builder.finish()) {
                    if (details.elo > 0) rated++;
                    yield JSON.stringify([id, details]) + "\n";
                }
            },
            createGzip(),
            createWriteStream(temp),
        );
        if (!rated) throw new Error("No player ratings generated");
        await rename(temp, target);
        console.log("MJD Elo ratings", rated);
    } finally {
        await rm(temp, {force: true});
    }
}

sync().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
