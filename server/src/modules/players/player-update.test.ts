import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtemp, rename, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
import {ObjectId} from "mongodb";
import type {AppContext} from "../../context/types";
import {getCatalogue} from "../../scraper/transfermarkt";
import type {PlayerType} from "./player.model";
import {playerChanges} from "./player-refresh";
import {updateAllPlayers, updatePlayerFromWebSites} from "./player-update.controller";

test("refresh preserves duplicate historical transfers and applies corrections without dropping other entries", () => {
    const move = {season: "2024-06-01", team: "Example FC", amount: ""};
    const saved = {
        transfers: [move, move],
        awards: [{name: "Award", number: "1"}],
        playerAttributes: [{name: "Passing", value: "82"}],
    } as PlayerType;
    assert.deepEqual(playerChanges(saved, saved), {});
    const changes = playerChanges(saved, {
        ...saved,
        transfers: [{...move, season: "2025-01-01", team: "Other FC"}],
        awards: [{name: "Award", number: "2"}],
        playerAttributes: [{name: "Passing", value: "85"}],
    });
    assert.equal(changes.transfers?.length, 3);
    assert.equal(changes.transfers?.[0].team, "Other FC");
    assert.deepEqual(changes.awards, [{name: "Award", number: "2"}]);
    assert.deepEqual(changes.playerAttributes, [{name: "Passing", value: "85"}]);
});

test("refresh reloads replaced files, only writes changed fields and records one history entry", async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "mjd-refresh-"));
    const oldFile = process.env.TRANSFERMARKT_FILE;
    const file = join(dir, "players.csv.gz");
    process.env.TRANSFERMARKT_FILE = file;
    const oldLegends = process.env.LEGENDS_FILE;
    process.env.LEGENDS_FILE = join(dir, "legends.json.gz");
    t.after(async () => {
        if (oldFile === undefined) delete process.env.TRANSFERMARKT_FILE;
        else process.env.TRANSFERMARKT_FILE = oldFile;
        if (oldLegends === undefined) delete process.env.LEGENDS_FILE;
        else process.env.LEGENDS_FILE = oldLegends;
        await rm(dir, {recursive: true, force: true});
    });
    async function replace(club: string, value: string) {
        await writeFile(
            file + ".tmp",
            gzipSync(
                [
                    "player_id,name,date_of_birth,current_club_name,market_value_in_eur,position,last_season",
                    ["1", "Max Example", "2000-02-20", club, value, "Attack", "2025"].join(","),
                ].join("\n"),
            ),
        );
        await rename(file + ".tmp", file);
    }
    await replace("Old FC", "500");
    const initial = (await getCatalogue())!.get("1")!;
    let saved: PlayerType = {...initial, _id: new ObjectId(), timestamp: new Date("2025-02-01")};
    const unknown = {...saved, _id: new ObjectId(), transfermarktId: "2"};
    const patches: Partial<PlayerType>[] = [];
    const history: unknown[] = [];
    const context = {
        players: {
            find: () => ({toArray: async () => [saved, unknown]}),
            findOne: async ({_id}: {_id: ObjectId}) => (_id.equals(saved._id) ? saved : unknown),
            findOneAndUpdate: async (filter: Partial<PlayerType>, update: {$set: Partial<PlayerType>}) => {
                assert.deepEqual(filter, {_id: saved._id, timestamp: saved.timestamp});
                patches.push(update.$set);
                saved = {...saved, ...update.$set};
                return saved;
            },
        },
        playerHistories: {insertOne: async (row: unknown) => history.push(row)},
    } as unknown as AppContext;
    const id = saved._id.toString();
    assert.equal((await updatePlayerFromWebSites(context, id))?.updateStatus, "unchanged");
    assert.equal(patches.length, 0);
    await replace("New FC", "900");
    const first = await updateAllPlayers(context);
    assert.deepEqual(first.counts, {updated: 1, unchanged: 0, unavailable: 1, failed: 0});
    assert.deepEqual(Object.keys(patches[0]).sort(), ["currentClub", "timestamp", "value"]);
    assert.equal(saved.currentClub, "New FC");
    assert.equal(saved.value, "900");
    assert.equal((await updatePlayerFromWebSites(context, id))?.updateStatus, "unchanged");
    assert.equal(history.length, 1);
    assert.equal(patches.length, 1);
    await writeFile(
        join(dir, "performance.jsonl.gz"),
        gzipSync(JSON.stringify(["1", {number: 9, awards: [{name: "Cup", number: "2"}]}])),
    );
    assert.equal((await updatePlayerFromWebSites(context, id))?.number, 9);
    assert.equal(patches.length, 2);
    assert.equal(history.length, 1);
    assert.deepEqual(saved.awards, [{name: "Cup", number: "2"}]);
    assert.equal((await updateAllPlayers(context)).counts.unchanged, 1);
    assert.equal(patches.length, 2);
});
