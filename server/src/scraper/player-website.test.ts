import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtemp, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
import {ObjectId} from "mongodb";
import {catalogueDetails} from "../modules/players/catalogue-search";
import {readCatalogue} from "./transfermarkt";
import {officialWebsite, parseWebsites, playerWebsite} from "./player-website";

const binding = (value: string, player = "Q1") => ({
    id: {value: "42"},
    player: {value: player},
    website: {value},
});
const provider = "https://www.transfermarkt.co.uk/alex/profil/spieler/42";
const site = "https://alexmueller.example/";

test("provider, club and social profiles and invalid schemes cannot become official websites", () => {
    for (const value of [
        provider,
        "https://transfermarkt.de/a",
        "https://example.org/players/alex",
        "https://m.facebook.com/alex",
        "https://instagram.com/alex",
        "javascript:void(0)",
        "http://127.0.0.1",
        "https://alex.example@another.example/",
        "//example.org",
        undefined,
    ]) {
        assert.equal(playerWebsite(value), "", value);
    }
    assert.equal(playerWebsite(site), site);
});

test("Wikidata matches require one player, a related domain and a matching ID", () => {
    const pick = (...bindings: ReturnType<typeof binding>[]) =>
        officialWebsite(parseWebsites({results: {bindings}}), "42", "Alex Müller");
    assert.equal(pick(binding(site), binding(site + "en/"), binding("http://alexmueller.example/")), site);
    assert.equal(pick(binding("https://some-club.example")), "");
    assert.equal(pick(binding(site), binding("https://mueller.example")), "");
    assert.equal(pick(binding(site), binding(site, "Q2")), "");
    assert.equal(officialWebsite(parseWebsites({results: {bindings: [binding(site)]}}), "41", "Alex Müller"), "");
});

test("search, canonical save data and existing profiles use the official site without replacing user links", async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "mjd-sites-"));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const file = join(dir, "players.csv.gz");
    await writeFile(
        file,
        gzipSync(
            "player_id,name,date_of_birth,current_club_name,market_value_in_eur,url\n42,Alex Müller,2001-01-01,FC,," +
                provider,
        ),
    );
    assert.equal((await readCatalogue(file)).get("42")?.website, "");
    await writeFile(join(dir, "websites.json"), JSON.stringify({results: {bindings: [binding(site)]}}));
    const catalogue = await readCatalogue(file);
    const hit = catalogue.get("42")!;
    assert.equal(hit.website, site);
    assert.equal(catalogue.search("Muller")[0].website, site);
    const saved = {...hit, _id: new ObjectId(), website: provider};
    assert.equal(catalogueDetails(saved, hit).website, site);
    assert.equal(saved.website, provider);
    assert.equal(catalogueDetails(saved, {...hit, website: ""}).website, "");
    assert.equal(catalogueDetails({...saved, website: "https://personal.example/"}, hit).website, undefined);
});
