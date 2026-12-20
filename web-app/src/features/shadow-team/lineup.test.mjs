import assert from "node:assert/strict"
import test from "node:test"
import { availableCandidates, editLineup, nextVacancy, searchCandidates } from "./lineup.ts"

const slots = ["lb", "cb", "rb"].map((id) => ({ id, positionGroup: "Defender" }))
const assignments = [{ slotId: "lb", playerIds: ["a", "b", "c"] }]

test("promoting a player keeps the previous starter, removing the starter advances the shortlist", () => {
  const promoted = editLineup(assignments, "lb", "promote", "c")
  assert.deepEqual(promoted[0].playerIds, ["c", "a", "b"])
  assert.deepEqual(editLineup(promoted, "lb", "remove", "c")[0].playerIds, ["a", "b"])
  assert.deepEqual(assignments[0].playerIds, ["a", "b", "c"])
})

test("one player can only be added once per squad and a slot holds at most five", () => {
  assert.equal(editLineup(assignments, "cb", "add", "b"), assignments)
  const four = editLineup(assignments, "lb", "add", "d")
  const full = editLineup(four, "lb", "add", "e")
  assert.deepEqual(full[0].playerIds, ["a", "b", "c", "d", "e"])
  assert.equal(editLineup(full, "lb", "add", "f"), full)
})

test("removing a legacy duplicate only clears its own slot", () => {
  const legacy = [...assignments, { slotId: "cb", playerIds: ["a"] }]
  assert.deepEqual(editLineup(legacy, "cb", "remove", "a"), assignments)
})

test("next open position wraps and skips both occupied slots and the current position", () => {
  const team = { slots, assignments }
  assert.equal(nextVacancy(team, slots[2]), slots[1])
  assert.equal(
    nextVacancy({ ...team, assignments: editLineup(assignments, "cb", "add", "d") }, slots[2]),
    undefined,
  )
})

test("search merges suggestions with available players, supports accents and excludes assigned players", () => {
  const player = { _id: "x", name: "João", position: "Defender", elo: 70 }
  const alternatives = [{ slotId: "cb", players: [{ player, score: 91, reasons: [] }] }]
  const candidates = availableCandidates({ assignments, alternatives }, slots[1], [
    player,
    { ...player, _id: "a" },
    { ...player, _id: "y", position: "Forward" },
    { ...player, _id: "z", name: "Lee", elo: 85, currentClub: "Green FC" },
  ])
  assert.deepEqual(
    candidates.map((item) => item.player._id),
    ["x", "z"],
  )
  assert.equal(searchCandidates(candidates, " JOAO ")[0].score, 91)
  assert.equal(searchCandidates(candidates, "green")[0].player._id, "z")
})
