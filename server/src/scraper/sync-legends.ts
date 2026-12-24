import {rename, writeFile} from "node:fs/promises";
import {gzipSync} from "node:zlib";
import {legendsFile, parseLegends, type Legend} from "./legends";
import {normalizePosition} from "./position";

// Former players that are missing from the Transfermarkt table, which starts in
// 2012. Wikidata is CC0. Photos keep the credit required by their own licence.
const headers = {
    "User-Agent": "MJD-FootballScout/1.0 (football data import; github.com/mahmoudjd/MJD-Footballscout)",
};
type Row = Record<string, string | undefined>;

async function request(url: string, init: RequestInit = {}) {
    for (let attempt = 1; ; attempt++) {
        let wait = attempt * 5;
        try {
            const response = await fetch(url, {...init, headers: {...headers, ...init.headers}, signal: AbortSignal.timeout(70000)});
            if (!response.ok) {
                // Both services say how long to pause when they get too many requests.
                wait = Math.min(Number(response.headers.get("retry-after")) || wait, 120);
                throw new Error(new URL(url).host + " HTTP " + response.status);
            }
            return await response.json();
        } catch (error) {
            if (attempt === 6) throw error;
            console.warn((error as Error).message, "- next attempt in", wait, "seconds");
            await new Promise((done) => setTimeout(done, wait * 1000));
        }
    }
}

async function sparql(query: string): Promise<Row[]> {
    const data = await request("https://query.wikidata.org/sparql", {
        method: "POST",
        headers: {Accept: "application/sparql-results+json"},
        body: new URLSearchParams({query}),
    });
    return data.results.bindings.map((row: Record<string, {value: string}>) =>
        Object.fromEntries(Object.entries(row).map(([key, {value}]) => [key, value])),
    );
}

const english = (from: string, to: string) => `${from} rdfs:label ${to} . FILTER(LANG(${to}) = "en")`;
const queries = {
    people: `?p wdt:P2446 ?id ; wikibase:sitelinks ?links . ${english("?p", "?name")}
        OPTIONAL { ?p p:P569 [ a wikibase:BestRank ; psv:P569 [ wikibase:timeValue ?born ; wikibase:timePrecision ?precision ] ] }
        OPTIONAL { ?p wdt:P570 ?died } OPTIONAL { ?p wdt:P2048 ?height } OPTIONAL { ?p wdt:P1477 ?birthName }
        OPTIONAL { ?p wdt:P18 ?image } OPTIONAL { ?p wdt:P8006 ?f . ${english("?f", "?foot")} }
        OPTIONAL { ?p wdt:P1532 ?s . ${english("?s", "?sport")} } OPTIONAL { ?p wdt:P27 ?c . ${english("?c", "?citizen")} }`,
    positions: `?p wdt:P413 ?x . ${english("?x", "?position")}`,
    teams: `?p p:P54 ?st . ?st ps:P54 ?t . ${english("?t", "?team")} ?st wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)
        OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
        OPTIONAL { ?st pq:P1350 ?apps } OPTIONAL { ?st pq:P1351 ?goals }`,
    awards: `?p p:P166 ?st . ?st ps:P166 ?a . ${english("?a", "?award")} ?st wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)`,
};

function group(rows: Row[]) {
    const output = new Map<string, Row[]>();
    for (const row of rows) output.set(row.p!, [...(output.get(row.p!) ?? []), row]);
    return output;
}

const year = (value?: string) => (/^\d{4}/.test(value ?? "") ? value!.slice(0, 4) : "");
const count = (value?: string) => (/^\d+$/.test(value ?? "") ? Number(value) : undefined);
const plural = (amount: number, word: string) => `${amount} ${word}${amount === 1 ? "" : "s"}`;
const national = /^(.+?) (?:men's |women's )?national (?:association )?(?:football|soccer) team$/i;

function career(rows: Row[]) {
    // Optional values can repeat a statement. Its first row is enough.
    const spells = [...new Map(rows.map((row) => [row.st, row])).values()];
    const clubs = spells
        .filter(({team}) => !/\bnational\b|\bolympic (football|soccer) team|\bunder-\d|\bU-?\d\d\b/i.test(team!))
        .sort((a, b) => (b.start ?? "").localeCompare(a.start ?? ""))
        .map(({team, start, end, apps, goals}) => {
            const [from, to] = [year(start), year(end)];
            const played = count(apps);
            const scored = count(goals);
            return {
                season: from && from === to ? from : from || to ? `${from}–${to}` : "",
                team: team!,
                amount:
                    played === undefined
                        ? "Appearances unknown"
                        : plural(played, "app") + (scored === undefined ? "" : " · " + plural(scored, "goal")),
            };
        });
    const [senior] = spells
        .filter(({team}) => national.test(team!) && !/under-|olympic|\bB\b/i.test(team!))
        .sort((a, b) => (count(b.apps) ?? 0) - (count(a.apps) ?? 0));
    return {clubs, caps: count(senior?.apps)?.toString() ?? "", country: senior?.team?.match(national)?.[1] ?? ""};
}

const plain = (html = "") =>
    html
        .replace(/<[^>]*>/g, "")
        .replace(/&(amp|quot|#0?39|nbsp|lt|gt);/g, (_, name) => ({amp: "&", quot: '"', nbsp: " ", lt: "<", gt: ">"})[name as string] ?? "'")
        .replace(/\s+/g, " ")
        .trim();

async function photos(files: string[]) {
    const output = new Map<string, {image: string; imageCredit: NonNullable<Legend["imageCredit"]>}>();
    for (let i = 0; i < files.length; i += 50) {
        const params = new URLSearchParams({
            action: "query",
            format: "json",
            formatversion: "2",
            prop: "imageinfo",
            iiprop: "url|extmetadata",
            iiextmetadatafilter: "Artist|LicenseShortName|Attribution",
            iiurlwidth: "500",
            titles: files.slice(i, i + 50).map((file) => "File:" + file).join("|"),
        });
        const {query} = await request("https://commons.wikimedia.org/w/api.php", {method: "POST", body: params});
        for (const page of query.pages) {
            const info = page.imageinfo?.[0];
            const license = plain(info?.extmetadata?.LicenseShortName?.value);
            if (!info || !license) continue;
            const author = plain(info.extmetadata.Attribution?.value || info.extmetadata.Artist?.value) || "Unknown author";
            output.set(page.title.slice(5), {
                image: info.thumburl.split("?")[0],
                imageCredit: {text: `${author.slice(0, 120)} · ${license}`, url: info.descriptionurl},
            });
        }
    }
    return output;
}

async function sync() {
    const found = await sparql(`SELECT DISTINCT ?p WHERE {
        ?p wdt:P2446 ?id ; wdt:P106 wd:Q937857 ; wdt:P569 ?born ; wikibase:sitelinks ?links .
        FILTER(?links >= 25 && YEAR(?born) < 1985) }`);
    const people = found.map(({p}) => "wd:" + p!.split("/").pop());
    console.log("Former players found:", people.length);

    const rows: Record<string, Row[]> = {people: [], positions: [], teams: [], awards: []};
    for (let i = 0; i < people.length; i += 250) {
        const values = `VALUES ?p { ${people.slice(i, i + 250).join(" ")} }`;
        for (const [name, body] of Object.entries(queries)) {
            for (const row of await sparql(`SELECT * WHERE { ${values} ${body} }`)) rows[name].push(row);
        }
        console.log("Read", Math.min(i + 250, people.length), "of", people.length);
    }

    const [positions, teams, awards] = [group(rows.positions), group(rows.teams), group(rows.awards)];
    const fileName = (url?: string) => (url ? decodeURIComponent(url.split("/Special:FilePath/")[1]).replace(/_/g, " ") : "");
    const images = await photos([...new Set(rows.people.flatMap(({image}) => fileName(image) || []))]);
    const legends = new Map<string, Legend>();
    for (const [id, [person]] of group(rows.people)) {
        const {clubs, caps, country} = career(teams.get(id) ?? []);
        if (!clubs.length || legends.has(person.id!)) continue;
        const height = Number(person.height);
        const honours = new Map((awards.get(id) ?? []).map(({st, award}) => [st, award!]));
        const counts = new Map<string, number>();
        for (const award of honours.values()) counts.set(award, (counts.get(award) ?? 0) + 1);
        legends.set(person.id!, {
            transfermarktId: person.id!,
            popularity: Number(person.links),
            name: person.name!,
            fullName: /^[\p{Script=Latin}\p{M}\s.'’-]+$/u.test(person.birthName ?? "") ? person.birthName! : person.name!,
            born: person.precision === "11" ? person.born!.slice(0, 10) : "",
            deceased: !!person.died,
            country: country || person.sport || person.citizen || "",
            // Heights are stored in centimetres or metres.
            height: height > 100 && height < 230 ? Math.round(height) : height > 1 && height < 2.3 ? Math.round(height * 100) : 0,
            position:
                (positions.get(id) ?? [])
                    .map(({position}) => normalizePosition(position))
                    .find((position) => /^(Goalkeeper|Defender|Midfielder|Forward)$/.test(position)) ?? "",
            preferredFoot: person.foot?.match(/left|right|both|ambi/i)?.[0].toLowerCase().replace("ambi", "both") ?? "",
            caps,
            transfers: clubs,
            awards: [...counts].map(([name, number]) => ({name, number: String(number)})),
            ...images.get(fileName(person.image)),
        });
    }

    const output = parseLegends([...legends.values()].sort((a, b) => b.popularity - a.popularity));
    if (output.length < 1000) throw new Error("Only " + output.length + " former players found");
    const target = legendsFile();
    const temp = `${target}.${process.pid}.tmp`;
    await writeFile(temp, gzipSync(JSON.stringify(output), {level: 9}));
    await rename(temp, target);
    console.log("Imported former players:", output.length);
}

sync().catch((error: Error) => {
    console.error("Legend import failed, keeping the previous file.", error.message);
    process.exitCode = 1;
});
