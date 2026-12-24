import assert from "node:assert/strict";
import { test } from "node:test";
import type { AppContext } from "../../context/types";
import { parseCompactCurrency } from "./compact-currency";
import { getPlayersHighlights, getPlayersStats } from "./player-stats.controller";

const contextWith = (players: object[]) =>
  ({ players: { find: () => ({ toArray: async () => players }) } }) as unknown as AppContext;

test("market values are read in every notation the sources use", () => {
  const cases: [unknown, unknown, number][] = [
    ["€1.5m", undefined, 1_500_000],
    ["1,5 Mio. €", undefined, 1_500_000],
    ["1,2 Mrd. €", undefined, 1_200_000_000],
    ["900 Tsd. €", undefined, 900_000],
    ["750k", undefined, 750_000],
    ["1.500.000", "€", 1_500_000],
    ["1,234.5", undefined, 1_235],
    ["1.234,5", undefined, 1_235],
    ["850,000", undefined, 850_000],
    [80, "million €", 80_000_000],
    ["2k", "million", 2_000], // the value's own unit wins over the hint
    [-5, undefined, 0],
    ["unknown", undefined, 0],
    [null, "m", 0],
  ];
  for (const [value, unit, expected] of cases)
    assert.equal(parseCompactCurrency(value, unit), expected, `${value} ${unit}`);
});

const players = [
  { _id: 1, name: "Star", age: 30, elo: 2000, value: "10", currency: "m", country: "Spain", position: "Goalkeeper", timestamp: new Date("2026-01-02") },
  { _id: 2, name: "Talent", age: 19, elo: 1500, value: "€90m", country: "Spain", position: "Goalkeeper", timestamp: "2026-01-01" },
  { _id: 3, name: "Sparse", age: 0, elo: 0 },
];

test("statistics skip missing ages and ratings instead of counting them as zero", async () => {
  const { positions, ...stats } = await getPlayersStats(contextWith(players));
  assert.deepEqual(stats, {
    totalPlayers: 3,
    averageAge: 24.5,
    averageElo: 1750,
    topCountries: [{ country: "Spain", count: 2 }, { country: "Unknown", count: 1 }],
    latestUpdate: "2026-01-02T00:00:00.000Z",
  });
  assert.deepEqual(positions.map(({ count }) => count), [2, 1]);
  assert.equal((await getPlayersStats(contextWith([]))).latestUpdate, null);
});

test("former players count as players but not towards the average age", async () => {
  const legend = { _id: 4, name: "Legend", age: 75, elo: 0, legend: true };
  const stats = await getPlayersStats(contextWith([...players, legend]));
  assert.equal(stats.totalPlayers, 4);
  assert.equal(stats.averageAge, 24.5);
});

test("highlights rank by rating, age and parsed market value", async () => {
  const names = (list: { name: string }[]) => list.map(({ name }) => name);
  const highlights = await getPlayersHighlights(contextWith(players));
  assert.deepEqual(names(highlights.topEloPlayers), ["Star", "Talent", "Sparse"]);
  assert.deepEqual(names(highlights.youngTalents), ["Talent"]);
  assert.deepEqual(names(highlights.marketLeaders), ["Talent", "Star", "Sparse"]);
});
