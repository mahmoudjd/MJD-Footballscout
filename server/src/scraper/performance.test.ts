import assert from "node:assert/strict";
import {test} from "node:test";
import {ObjectId} from "mongodb";
import {catalogueDetails} from "../modules/players/catalogue-search";
import type {PlayerType} from "../modules/players/player.model";
import {PerformanceBuilder, eloChange} from "./performance";
import {addPlayerElo, cachedRating, matchRating} from "./player-elo";

test("equal-strength Elo updates reflect result and playing time", () => {
    assert.equal(eloChange(1500, 1500, 1, 90), 10);
    assert.equal(eloChange(1500, 1500, 0, 45), -5);
    assert.equal(eloChange(1500, 1500, 0.5, 120), 0);
    assert.ok(eloChange(1500, 1600, 1, 90) > 10);
});

function season(matches = 5, missingAway = false) {
    const builder = new PerformanceBuilder();
    builder.competition({competition_id: "Cup", name: "test-cup"});
    builder.player({player_id: "11", current_club_id: "1"});
    for (let i = matches; i > 0; i--) {
        const game_id = String(i);
        builder.game({
            game_id,
            date: "2025-01-0" + i,
            competition_id: "Cup",
            round: i === matches ? "Final" : "Group",
            home_club_id: "1",
            away_club_id: "2",
            home_club_goals: "1",
            away_club_goals: "0",
        });
        for (const club of missingAway ? ["1"] : ["1", "2"]) {
            for (let j = 1; j <= 11; j++) {
                const player_id = club + j;
                const appearance = {
                    game_id,
                    player_id,
                    player_club_id: club,
                    minutes_played: "90",
                    goals: player_id === "11" ? "1" : "0",
                    assists: "0",
                    yellow_cards: "0",
                    red_cards: "0",
                };
                builder.appearance(appearance);
                builder.appearance(appearance);
                builder.lineup({
                    game_id,
                    player_id,
                    club_id: club,
                    type: "starting_lineup",
                    team_captain: "1",
                    number: "7",
                });
            }
        }
    }
    builder.award("11", "Best player", 2);
    for (const transfer_date of ["2024-12-01", "2026-02-01"]) {
        builder.transfer({player_id: "11", transfer_date, transfer_fee: "1200000", to_club_name: "FC Barcelona"});
    }
    return new Map(builder.finish());
}

test("only eligible matches count towards Elo, while appearances still produce statistics", () => {
    const short = season(4).get("11")!;
    assert.equal(short.elo, 0);
    assert.equal(short.playerAttributes.length, 0);
    const sparse = season(5, true).get("11")!;
    assert.equal(sparse.performance?.ratedGames, 0);
    assert.equal(sparse.performance?.minutes, 450);
    assert.equal(sparse.elo, 0);
    assert.equal(sparse.performance?.rawElo, undefined);
});

test("players receive a per-minute score, honours, lineup and transfer records", () => {
    const players = season();
    const winner = players.get("11")!;
    assert.ok(winner.elo > 50);
    assert.ok(players.get("21")!.elo < 50);
    assert.equal(winner.performance?.asOf, "2025-01-05");
    assert.equal(winner.performance?.starts, 5);
    assert.equal(winner.performance?.captainGames, 5);
    assert.equal(winner.number, 7);
    assert.equal(winner.performance?.goals, 5);
    assert.deepEqual(
        winner.playerAttributes.map((p) => p.value),
        ["100", "0", "100", "100", "100", "100"],
    );
    assert.deepEqual(winner.titles, [{name: "Test Cup", number: "1"}]);
    assert.deepEqual(players.get("21")!.titles, []);
    assert.deepEqual(winner.awards, [{name: "Best player", number: "2"}]);
    assert.deepEqual(winner.transfers, [{season: "2024-12-01", team: "FC Barcelona", amount: "1,200,000"}]);
});

test("only complete league schedules with a confirmed leader yield a league title", () => {
    function league(skipLastFixture: boolean) {
        const builder = new PerformanceBuilder();
        let id = 0;
        for (let home = 1; home <= 8; home++) {
            for (let away = 1; away <= 8; away++) {
                if (home === away || (skipLastFixture && home === 8 && away === 7)) continue;
                const game_id = String(++id);
                const winner = Math.min(home, away);
                builder.game({
                    game_id,
                    date: "2025-05-01",
                    competition_id: "L1",
                    season: "2024",
                    round: "14. Matchday",
                    home_club_id: String(home),
                    away_club_id: String(away),
                    home_club_position: String(home),
                    away_club_position: String(away),
                    home_club_goals: home === winner ? "1" : "0",
                    away_club_goals: away === winner ? "1" : "0",
                });
                for (const club of [home, away]) {
                    for (let member = 1; member <= 11; member++) {
                        builder.appearance({
                            game_id,
                            player_id: String(club * 100 + member),
                            minutes_played: "90",
                            player_club_id: String(club),
                            goals: club === winner && member === 1 ? "1" : "0",
                        });
                    }
                }
            }
        }
        return new Map(builder.finish());
    }
    const full = league(false);
    assert.deepEqual(full.get("101")?.titles, [{name: "Bundesliga", number: "1"}]);
    assert.equal(full.get("101")?.awards[0].name, "Bundesliga top scorer (recorded goals)");
    assert.deepEqual(full.get("201")?.titles, []);
    const incomplete = league(true);
    assert.deepEqual(incomplete.get("101")?.titles, []);
    assert.deepEqual(incomplete.get("101")?.awards, []);
});

const pedri = {
    name: "Pedri",
    currentClub: "FC Barcelona",
    position: "Midfielder",
    transfermarktId: "123",
} as PlayerType;
const row = {player_id: "133609", player_name: "Pedri", current_team: "Barcelona", position: "Midfielder", elo: 2646.4};

test("a saved rating and custom attributes are preserved when filling missing fields", () => {
    const hit = {...pedri, ...season().get("11")!};
    const saved = {...pedri, _id: new ObjectId(), elo: 93, playerAttributes: [{name: "Passing", value: "94"}]};
    const patch = catalogueDetails(saved, hit);
    assert.equal(patch.elo, undefined);
    assert.equal(patch.performance?.rawElo, undefined);
    assert.equal(patch.performance?.matchIndicators, false);
    assert.equal(patch.playerAttributes, undefined);
    assert.equal(patch.performance?.goals, 5);
    assert.equal(saved.performance, undefined);
    assert.deepEqual(catalogueDetails({...saved, transfermarktId: "999"}, hit), {});
});

test("PlayerElo rejects conflicting clubs, positions and ambiguous matches", () => {
    assert.equal(matchRating(pedri, [row])?.elo, 2646.4);
    assert.equal(matchRating(pedri, [row, row]), undefined);
    assert.equal(matchRating(pedri, [{...row, current_team: "Other FC"}]), undefined);
    assert.equal(matchRating(pedri, [{...row, position: "Forward"}]), undefined);
});

test("PlayerElo is optional, caches concurrent requests and falls back on quota exhaustion", async (t) => {
    const key = process.env.PLAYERELO_API_KEY;
    t.after(() => {
        if (key === undefined) delete process.env.PLAYERELO_API_KEY;
        else process.env.PLAYERELO_API_KEY = key;
    });
    let requests = 0;
    const mock = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
        requests++;
        assert.equal(new Headers(init.headers).get("Authorization"), "Bearer example");
        if (url.includes("missing")) return new Response(null, {status: 429});
        return Response.json([row]);
    });
    delete process.env.PLAYERELO_API_KEY;
    assert.equal((await addPlayerElo("Pedri", [pedri]))[0], pedri);
    assert.equal(mock.mock.callCount(), 0);
    process.env.PLAYERELO_API_KEY = "example";
    const results = await Promise.all(["Pedri", "pedri"].map((q) => addPlayerElo(q, [pedri])));
    assert.equal(requests, 1);
    assert.equal(results[0][0].playerElo?.elo, 2646.4);
    assert.equal(cachedRating("123")?.playerId, "133609");
    assert.equal((await addPlayerElo("missing", [pedri]))[0], pedri);
    const namesakes = await addPlayerElo("Pedri", [pedri, {...pedri, transfermarktId: "124"}]);
    assert.equal(namesakes[1].playerElo, undefined);
});
