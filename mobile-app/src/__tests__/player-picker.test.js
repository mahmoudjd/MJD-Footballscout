import { addPicks, addPicksAtOnce, findPlayers } from "@/src/utils/playerPicker"

const players = [
  { _id: "a", name: "José Low", position: "Centre Midfielder", currentClub: "North", elo: 60 },
  { _id: "b", name: "Jose High", position: "Defender", currentClub: "South", elo: 80 },
]
const catalogue = [
  { _id: "a", name: "José Low", position: "Centre Midfielder", elo: 60 },
  { _id: "c", name: "Other Spelling", position: "Defender", elo: 70 },
  { transfermarktId: "9", name: "New José", position: "Defender" },
]
const find = (options) => {
  const { saved, unsaved } = findPlayers({
    players,
    catalogue,
    search: "jose",
    position: null,
    ...options,
  })
  return [saved.map((player) => player._id).join(""), unsaved.length]
}

test("search ignores accents, sorts by ELO and lists no player twice", () => {
  expect(find({})).toEqual(["bca", 1]);
  expect(find({ catalogue: [], search: "north" })).toEqual(["a", 0]);
})

test("position and watchlist narrow the results", () => {
  expect(find({ position: "Midfielder" })).toEqual(["a", 0]);
  expect(find({ position: "Defender" })).toEqual(["bc", 1]);
  expect(find({ onlyIds: new Set(["a"]) })).toEqual(["a", 0]);
})

test("one failure does not stop the others and a retry does not save the player again", async () => {
  const added = []
  const picks = ["1", "2", "3"].map((transfermarktId) => ({
    player: { transfermarktId },
    priority: "high",
  }))
  const save = async (player) => {
    if (player.transfermarktId === "1") throw new Error("offline")
    return { ...player, _id: `saved-${player.transfermarktId}` }
  }
  const failed = await addPicks(picks, save, async (id, priority) => {
    if (id === "saved-2") throw new Error("offline")
    added.push([id, priority])
  })
  expect(added).toEqual([["saved-3", "high"]]);
  expect(failed.map((pick) => pick.player._id)).toEqual([undefined, "saved-2"]);
})

test("several players are added with one request and stay picked when it fails", async () => {
  const picks = [{ player: { _id: "a" } }, { player: { transfermarktId: "1" } }, { player: { transfermarktId: "2" } }]
  const save = async (player) => {
    if (player.transfermarktId === "2") throw new Error("offline")
    return { ...player, _id: "saved" }
  }
  const requests = []
  const failed = await addPicksAtOnce(picks, save, async (ids) => requests.push(ids))
  expect([requests, failed]).toEqual([[["a", "saved"]], [picks[2]]])
  const all = await addPicksAtOnce(picks, save, async () => { throw new Error("offline") })
  expect(all.map((pick) => pick.player._id)).toEqual(["a", "saved", undefined])
})
