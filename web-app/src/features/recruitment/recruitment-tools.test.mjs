import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import test from "node:test"

registerHooks({
  resolve: (path, context, next) =>
    next(
      path.startsWith("@/") ? new URL(`../../${path.slice(2)}.ts`, import.meta.url).href : path,
      context,
    ),
})
const { matchesSearch, rankByFit, suggestSuccessors } = await import("./recruitment-tools.ts")

const player = (_id, position, age, elo, value) => ({ _id, position, age, elo, value })
const players = [
  player("a", "Forward", 22, 80, "20 Mio"),
  player("b", "Forward", 30, 90, "5 Mio"),
  player("c", "Forward", 24, 70, "40 Mio"),
  player("d", "Forward", 24, 60, "1 Mio"),
  player("e", "Defender", 20, 99, "900k"),
]
const ids = (items) => items.map((item) => item._id).join("")

test("a saved search applies only the limits that are set", () => {
  const any = { position: "", minAge: null, maxAge: null, minElo: null, maxElo: null }
  const find = (limits) =>
    ids(players.filter((item) => matchesSearch(item, { ...any, maxValue: null, ...limits })))
  assert.equal(find({}), "abcde")
  assert.equal(find({ position: "Forward", maxAge: 24, minElo: 70 }), "ac")
  assert.equal(find({ minAge: 21, maxElo: 90, maxValue: 5_000_000 }), "bd")
})

test("successors share the position, best ELO first", () => {
  assert.deepEqual(suggestSuccessors(players, "a"), ["b", "c", "d"])
  assert.deepEqual(suggestSuccessors(players, "e"), [])
})

test("the fit score follows the weights and the pipeline stage", () => {
  const rank = (weights, maxValue = 20_000_000) =>
    rankByFit(
      { targetAge: 24, maxValue, weights: { elo: 0, age: 0, value: 0, scouting: 0, ...weights } },
      players,
      [{ playerId: "c", stage: "negotiation" }],
    ).map((item) => [item.player._id, item.score])
  assert.deepEqual(rank({ elo: 1 })[0], ["e", 99])
  assert.deepEqual(rank({ scouting: 1 }).slice(0, 2), [
    ["c", 96],
    ["a", 50],
  ])
  assert.deepEqual(rank({ age: 1, value: 1 })[0], ["d", 99])
  assert.deepEqual(rank({ value: 1 }, 0)[0], ["a", 50])
  assert.deepEqual(rank({})[0], ["a", 0])
})
