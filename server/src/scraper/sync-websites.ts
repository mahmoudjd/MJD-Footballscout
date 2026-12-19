import {mkdir, readFile, rename, rm, writeFile} from "node:fs/promises";
import {dirname, join} from "node:path";
import {catalogueFile} from "./transfermarkt";
import {parseWebsites} from "./player-website";

const query = `SELECT DISTINCT ?player ?id ?website WHERE {
  ?player wdt:P2446 ?id ; p:P856 ?site .
  ?site a wikibase:BestRank ; ps:P856 ?website .
  FILTER NOT EXISTS { ?site pq:P582 ?end }
}`;

async function sync() {
    const target = join(dirname(catalogueFile()), "websites.json");
    await mkdir(dirname(target), {recursive: true});
    const temp = target + "." + process.pid + ".tmp";
    let raw: string;
    if (process.argv[2]) {
        raw = await readFile(process.argv[2], "utf8");
    } else {
        const params = new URLSearchParams({format: "json", query});
        const response = await fetch("https://query.wikidata.org/sparql?" + params, {
            signal: AbortSignal.timeout(80000),
            headers: {
                "User-Agent": "MJD-FootballScout/1.0 (football data import; github.com/mahmoudjd/MJD-Footballscout)",
            },
        });
        if (!response.ok) throw new Error("Wikidata HTTP " + response.status);
        raw = await response.text();
    }
    const index = parseWebsites(JSON.parse(raw));
    if (![...index.values()].some((entry) => entry.entity && entry.urls.size))
        throw new Error("No valid website entries");
    try {
        await writeFile(temp, raw);
        await rename(temp, target);
        console.log("Imported Wikidata website records for", index.size, "player IDs. Restart the API to load them.");
    } finally {
        await rm(temp, {force: true});
    }
}
sync().catch((error: Error) => {
    console.error("Website import failed, keeping the previous index.", error.message);
    process.exitCode = 1;
});
