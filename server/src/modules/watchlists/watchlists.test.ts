import assert from "node:assert/strict";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";
import { ObjectId } from "mongodb";
import type { AppContext } from "../../context/types";
import { ApiError } from "../../middleware/customErrors";
import {
  addPlayerToWatchlist,
  removePlayerFromWatchlist,
  reorderWatchlistPlayers,
  updateWatchlist,
} from "./watchlists.controller";

const USER = "user-1";
const [a, b, c, d] = Array.from({ length: 4 }, () => new ObjectId().toHexString());

/** One stored watchlist. Each call is atomic, but calls interleave as they do in MongoDB. */
function setup(playerIds: string[]) {
  const id = new ObjectId();
  const doc: Record<string, any> = { _id: id, userId: USER, name: "List", playerIds };
  const matches = (filter: Record<string, unknown>) =>
    Object.entries(filter).every(([key, value]) =>
      value instanceof ObjectId ? value.equals(doc[key]) : isDeepStrictEqual(value, doc[key]),
    );
  const context = {
    players: { findOne: async () => ({}) },
    watchlists: {
      findOne: async (filter: any) => (matches(filter) ? { ...doc } : null),
      findOneAndUpdate: async (filter: any, update: any) => {
        if (!matches(filter)) return null;
        for (const operator of Object.keys(update)) assert.ok(["$set", "$addToSet", "$pull"].includes(operator));
        Object.assign(doc, update.$set);
        const added = update.$addToSet?.playerIds;
        if (added && !doc.playerIds.includes(added)) doc.playerIds = [...doc.playerIds, added];
        const pulled = update.$pull?.playerIds;
        if (pulled) doc.playerIds = doc.playerIds.filter((playerId: string) => playerId !== pulled);
        return { ...doc };
      },
    },
  } as unknown as AppContext;
  return { context, doc, id: id.toHexString() };
}

test("players added at the same time are all kept", async () => {
  const { context, doc, id } = setup([a]);
  await Promise.all([b, c, b].map((playerId) => addPlayerToWatchlist(context, id, USER, { playerId })));
  assert.deepEqual([...doc.playerIds].sort(), [a, b, c].sort());
});

test("adding and removing at the same time keeps both changes", async () => {
  const { context, doc, id } = setup([a, b]);
  await Promise.all([
    addPlayerToWatchlist(context, id, USER, { playerId: c }),
    removePlayerFromWatchlist(context, id, USER, a),
  ]);
  assert.deepEqual(doc.playerIds, [b, c]);
});

test("reordering does not undo changes made at the same time", async () => {
  const { context, doc, id } = setup([a, b, c]);
  await Promise.all([
    reorderWatchlistPlayers(context, id, USER, { playerIds: [c, b, a] }),
    addPlayerToWatchlist(context, id, USER, { playerId: d }),
    removePlayerFromWatchlist(context, id, USER, b),
  ]);
  assert.deepEqual(doc.playerIds, [c, a, d]);
});

test("reordering ignores unknown players and keeps the ones left out", async () => {
  const { context, doc, id } = setup([a, b, c]);
  await reorderWatchlistPlayers(context, id, USER, { playerIds: [c, d] });
  assert.deepEqual(doc.playerIds, [c, a, b]);
});

test("another user's watchlist stays untouched", async () => {
  const { context, doc, id } = setup([a]);
  const notFound = (error: unknown) => error instanceof ApiError && error.status === 404;
  await assert.rejects(addPlayerToWatchlist(context, id, "user-2", { playerId: b }), notFound);
  await assert.rejects(removePlayerFromWatchlist(context, id, "user-2", a), notFound);
  await assert.rejects(reorderWatchlistPlayers(context, id, "user-2", { playerIds: [a] }), notFound);
  await assert.rejects(updateWatchlist(context, id, "user-2", { name: "Mine" }), notFound);
  assert.deepEqual([doc.name, doc.playerIds], ["List", [a]]);
});
