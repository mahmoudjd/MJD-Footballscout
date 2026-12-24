import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {mkdtemp, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
import {ObjectId} from "mongodb";
import axios from "axios";
import {resetApiFootballClient} from "./extractApiFootball";
import type {AppContext} from "../context/types";
import {searchPlayers} from "../modules/players/player-search.controller";
import {updatePlayerFromWebSites} from "../modules/players/player-update.controller";
import {createPlayer} from "../modules/players/players.controller";
import {profileDetails} from "../modules/players/catalogue-search";
import {getCatalogue, readCatalogue} from "./transfermarkt";

const csv = [
    "player_id,name,date_of_birth,current_club_name,market_value_in_eur,highest_market_value_in_eur,country_of_citizenship,position,foot,height_in_cm,last_season",
    '12,Alex Mártin,2001-08-21 00:00:00,"Town, FC",2000000,4000000,Spain,Attack,right,182,2024',
    "13,Alex Martin,2004-10-10,New FC,8000000,9000000,Spain,Midfield,left,173,2025",
    "14,Martin Ødegaard,1998-12-17,Arsenal,,,Norway,Midfield,left,,2025",
    "15,Martin,,,,,,,,,2021",
    "315858,Gianluigi Donnarumma,1999-02-25,City FC,40000000,,Italy,Goalkeeper,right,196,2025",
    "88685,Antonio Donnarumma,1990-07-07,Town FC,50000,,Italy,Goalkeeper,right,192,2024",
].join("\n");
let dir: string;
const previous = process.env.TRANSFERMARKT_FILE;
const previousLegends = process.env.LEGENDS_FILE;
before(async () => {
    dir = await mkdtemp(join(tmpdir(), "mjd-catalogue-"));
    process.env.TRANSFERMARKT_FILE = join(dir, "players.csv.gz");
    process.env.LEGENDS_FILE = join(dir, "legends.json.gz");
    await writeFile(process.env.TRANSFERMARKT_FILE, gzipSync(csv));
    await writeFile(process.env.LEGENDS_FILE, gzipSync("[]"));
});
after(async () => {
    if (previous === undefined) delete process.env.TRANSFERMARKT_FILE;
    else process.env.TRANSFERMARKT_FILE = previous;
    if (previousLegends === undefined) delete process.env.LEGENDS_FILE;
    else process.env.LEGENDS_FILE = previousLegends;
    await rm(dir, {recursive: true, force: true});
});

test("CSV search ranks exact names before prefixes, handles accents and computes age on read", async () => {
    const catalogue = (await getCatalogue())!;
    assert.equal(catalogue.size, 6);
    assert.deepEqual(catalogue.search("MARTIN").map(p => p.transfermarktId), ["13", "12", "15", "14"]);
    assert.equal(catalogue.search("Odegaard")[0].position, "Midfielder");
    assert.equal(catalogue.search("alex-martin").length, 2);
    assert.deepEqual(catalogue.search("..."), []);
    const player = catalogue.get("12", new Date("2026-08-20"))!;
    assert.equal(player.currentClub, "Town, FC");
    assert.equal(player.position, "Forward");
    assert.equal(player.age, 24);
    assert.equal(catalogue.get("12", new Date("2026-08-21"))!.age, 25);
    assert.equal(player.currency, "€");
    assert.equal(player.highstValue, "4000000 €");
    assert.equal(catalogue.get("15")!.currency, "");
    assert.equal(catalogue.get("15")!.age, 0);
});

test("spelling suggestions rank Donnarumma but never link a misspelled saved profile", async () => {
    const catalogue = (await getCatalogue())!;
    for (const term of ["dounaroma", "Donnaruma", "Donnarumma"]) {
        assert.deepEqual(catalogue.search(term).map((p) => p.transfermarktId), ["315858", "88685"]);
    }
    assert.equal(catalogue.search("Gianluigi Dounaroma")[0].transfermarktId, "315858");
    assert.equal(catalogue.match({name: "Gianluigi Dounaroma"}), undefined);
    assert.deepEqual(catalogue.search("zzz"), []);
});

test("search keeps working when the API-Football account is suspended or the catalogue is offline", async (t) => {
    const env = {...process.env};
    t.after(() => {
        for (const key of ["API_FOOTBALL_KEY", "SCRAPERS_ENABLED", "TRANSFERMARKT_FILE"]) {
            if (env[key] === undefined) delete process.env[key];
            else process.env[key] = env[key];
        }
        resetApiFootballClient();
    });
    process.env.API_FOOTBALL_KEY = "test";
    process.env.SCRAPERS_ENABLED = "false";
    resetApiFootballClient();
    const context = {players: {find: () => ({toArray: async () => []})}} as unknown as AppContext;
    const sports = t.mock.method(globalThis, "fetch", async () => {
        throw new Error("offline");
    });
    let suspended = true;
    const get = t.mock.fn(async () => ({
        status: 200,
        data: suspended
            ? {errors: {access: "Your account is suspended, check on https://dashboard.api-football.com."}}
            : {response: [{player: {name: "Gianluigi Sample"}}]},
    }));
    t.mock.method(axios, "create", () => ({get}));

    assert.equal((await searchPlayers(context, "Donnarumma"))[0].transfermarktId, "315858");
    assert.equal(get.mock.callCount(), 0);
    assert.equal(sports.mock.callCount(), 0);
    assert.equal((await searchPlayers(context, "dounaroma"))[0].transfermarktId, "315858");
    assert.equal(get.mock.callCount(), 1);
    assert.deepEqual(await searchPlayers(context, "Nobody Named This"), []);
    assert.equal(get.mock.callCount(), 1);

    suspended = false;
    t.mock.timers.enable({apis: ["Date"], now: Date.now()});
    t.mock.timers.tick(15 * 60_000);
    process.env.TRANSFERMARKT_FILE = join(dir, "missing.csv.gz");
    assert.equal((await searchPlayers(context, "Gianluigi Sample"))[0].name, "Gianluigi Sample");
    assert.equal(get.mock.callCount(), 2);

    process.env.TRANSFERMARKT_FILE = join(dir, "players.csv.gz");
    const combined = await searchPlayers(context, "Gianluigi");
    assert.deepEqual(combined.map((p) => p.name), ["Gianluigi Donnarumma", "Gianluigi Sample"]);
    assert.equal(get.mock.callCount(), 3);
});

test("invalid files cannot replace the catalogue", async () => {
    const file = join(dir, "invalid.csv.gz");
    await writeFile(file, gzipSync("id,name\n12,Alex"));
    await assert.rejects(readCatalogue(file), /Missing players.csv column/);
    await writeFile(file, gzipSync(csv + "\n" + csv.split("\n")[1]));
    await assert.rejects(readCatalogue(file), /Duplicate Transfermarkt ID/);
});

test("search is read-only and matches legacy profiles by birth date and name", async () => {
    const legacy = {_id: new ObjectId(), name:"Alex Martin", fullName:"Alex Martin", born:"10 Oct 2004", country:"Spain"};
    const context = {players:{find:()=>({toArray:async()=>[legacy]})}} as unknown as AppContext;
    const hits = await searchPlayers(context, "Alex Martin");
    assert.equal(hits.length, 2);
    assert.equal(hits[0], legacy);
    assert.ok(!("_id" in hits[1]));
    assert.equal(hits[1].transfermarktId, "12");
});

test("legacy profiles can link by full name or by initials with a matching birth date", async () => {
    const catalogue = (await getCatalogue())!;
    const saved = {
        ...catalogue.get("14")!,
        _id: new ObjectId(),
        transfermarktId: undefined,
        name: "M. Odegaard",
        title: "",
        fullName: "Martin Odegaard",
        born: "",
    };
    assert.equal(profileDetails(saved, catalogue)?.transfermarktId, undefined);
    assert.equal(profileDetails(saved, catalogue, true)?.transfermarktId, "14");
    assert.equal(catalogue.match({name: "A. Martin", born: "21.08.2001"})?.transfermarktId, "12");
    assert.equal(catalogue.match({name: "Andrew Martin", born: "21.08.2001"}), undefined);
    assert.equal(catalogue.match({name: "Alex Martin", born: "October 10, 2004"})?.transfermarktId, "13");
    assert.equal(catalogue.match({name: "Alex Martin", born: "1998-12-17"}), undefined);
    assert.equal(catalogue.match({name: "Martin Odegaard", country: "Spain"}), undefined);
});

test("ambiguous names cannot be resolved by a less complete online source", async (t) => {
    const saved = {_id: new ObjectId(), name: "Alex Martin", born: ""};
    const context = {players: {findOne: async () => saved}} as unknown as AppContext;
    const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({player: null}));
    const result = await updatePlayerFromWebSites(context, saved._id.toString());
    assert.equal(result?.updateStatus, "unavailable");
    assert.equal(fetchMock.mock.callCount(), 0);
});

test("a partial catalogue hit still allows an online search, while an exact saved hit skips it", async (t) => {
    const fetchMock = t.mock.method(globalThis, "fetch", async () =>
        Response.json({
            player: [
                {idPlayer: "100", strSport: "Soccer", strPlayer: "Alex Jones", strTeam: "_Retired"},
                {idPlayer: "101", strSport: "Basketball", strPlayer: "Alex Smith"},
            ],
        }),
    );
    const rows: unknown[] = [];
    const context = {players: {find: () => ({toArray: async () => rows})}} as unknown as AppContext;
    const results = await searchPlayers(context, "Alex");
    assert.equal(fetchMock.mock.callCount(), 1);
    assert.equal(results.length, 3);
    const online = results.find((p) => p.sportsDbId === "100")!;
    assert.equal(online.name, "Alex Jones");
    assert.equal(online.currentClub, "");
    rows.push({...online, _id: new ObjectId()});
    assert.deepEqual(await searchPlayers(context, "Alex Jones"), rows);
    assert.equal(fetchMock.mock.callCount(), 1);
});

test("save uses the canonical catalogue entry and returns the same saved profile on repeat", async () => {
    let saved: Record<string, unknown> | undefined;
    let writes = 0;
    const context = {players:{
        find:()=>({toArray:async()=>saved?[saved]:[]}),
        findOneAndUpdate:async(filter:unknown, update:{$setOnInsert:Record<string,unknown>}, options:unknown)=>{
            assert.deepEqual(filter, {transfermarktId:"12"});
            assert.deepEqual(options, {upsert:true, returnDocument:"after"});
            writes++;
            saved={...update.$setOnInsert, _id:new ObjectId()};
            return saved;
        },
    }} as unknown as AppContext;
    const selected = {transfermarktId:"12", name:"Edited", value:"1"};
    const first = await createPlayer(context, selected);
    assert.equal(first?.name, "Alex Mártin");
    assert.equal(first?.value, "2000000");
    assert.equal(await createPlayer(context, selected), first);
    assert.equal((await searchPlayers(context, "Alex Martin"))[1], first);
    await assert.rejects(createPlayer(context, {transfermarktId:"999"}), /no longer in catalogue/);
    await assert.rejects(createPlayer(context, {transfermarktId: {}}), /Invalid Transfermarkt ID/);
    assert.equal(writes, 1);
});

test("former players join the catalogue without replacing its records", async () => {
    const legend = {
        transfermarktId: "3373",
        popularity: 120,
        name: "Ronaldinho Martin",
        fullName: "Ronaldo de Assis Moreira",
        born: "1980-03-21",
        deceased: false,
        country: "Brazil",
        height: 182,
        position: "Midfielder",
        preferredFoot: "right",
        caps: "97",
        transfers: [{season: "2003–2008", team: "FC Barcelona", amount: "145 apps · 70 goals"}],
        awards: [{name: "Ballon d'Or", number: "1"}],
        image: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Ronaldinho.jpg",
        imageCredit: {text: "Someone · CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Ronaldinho.jpg"},
    };
    const lesserKnown = {...legend, transfermarktId: "900", popularity: 30, name: "Old Martin", fullName: "Old Martin", deceased: true};
    await writeFile(process.env.LEGENDS_FILE!, gzipSync(JSON.stringify([legend, lesserKnown, {...legend, transfermarktId: "12"}])));
    const catalogue = (await getCatalogue())!;
    assert.equal(catalogue.size, 8);
    assert.equal(catalogue.get("12")!.name, "Alex Mártin");

    const [player] = catalogue.search("ronaldinho");
    assert.equal(player.transfermarktId, "3373");
    assert.equal(player.legend, true);
    assert.equal(player.value, "");
    assert.equal(player.elo, 0);
    assert.deepEqual(player.transfers, legend.transfers);
    assert.deepEqual(player.imageCredit, legend.imageCredit);
    assert.equal(catalogue.search("de Assis Moreira")[0].transfermarktId, "3373");
    // Famous names come first, others after the current players.
    assert.deepEqual(catalogue.search("martin").map((p) => p.transfermarktId), ["3373", "13", "12", "15", "900", "14"]);
    assert.equal(catalogue.get("900")!.age, 0);
    assert.equal(catalogue.get("900")!.status, "Deceased");
});
