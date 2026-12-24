import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import { ObjectId } from "mongodb";
import type { AppContext } from "../../context/types";
import { testRequest } from "../../shared/test-request";
import { cachePlayers } from "./players-cache";
import { createPlayer, deletePlayerById } from "./players.controller";
import createPlayersRouter from "./players.router";

function setup() {
  let saved: any[] = [{ _id: new ObjectId(), name: "Ada", age: 20, elo: 80, position: "Forward" }];
  let reads = 0;
  const context = {
    players: {
      find: () => ({ toArray: async () => (reads++, [...saved]) }),
      findOne: async (query: any) => saved.find((player) => player._id.equals(query._id)) ?? null,
      insertOne: async (player: any) => {
        const _id = new ObjectId();
        saved.push({ ...player, _id });
        return { insertedId: _id };
      },
      deleteOne: async ({ _id }: any) => {
        saved = saved.filter((player) => !player._id.equals(_id));
        return { acknowledged: true };
      },
    },
  } as unknown as AppContext;
  const app = express().use(createPlayersRouter(context));
  const names = async () =>
    (await testRequest(app, "GET", "/players")).body.map((player: any) => player.name);
  return { app, context, names, reads: () => reads, first: saved[0] };
}

const input = {
  name: "Ben", fullName: "Ben B", age: 21, number: 9, currentClub: "", caps: "", country: "Germany",
  weight: 70, height: 180, position: "Forward", value: "1", currency: "€", highstValue: "", elo: 70,
  born: "2005-01-01", title: "", status: "", otherNation: "", website: "", playerAttributes: [],
  titles: [], awards: [], transfers: [],
};

test("reads the players once and again after each change", async () => {
  const { app, context, names, reads, first } = setup();
  assert.deepEqual(await names(), ["Ada"]);
  assert.deepEqual(await names(), ["Ada"]);
  assert.equal(reads(), 1);
  assert.equal((await testRequest(app, "GET", "/players/stats")).body.totalPlayers, 1);

  await createPlayer(context, input);
  assert.deepEqual(await names(), ["Ada", "Ben"]);
  assert.equal((await testRequest(app, "GET", "/players/stats")).body.totalPlayers, 2);

  await deletePlayerById(context, String(first._id));
  assert.deepEqual(await names(), ["Ben"]);
});

test("does not keep a failed read, and expires", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const context = {} as AppContext;
  await assert.rejects(cachePlayers(context, "list", async () => Promise.reject(new Error("down"))));
  let calls = 0;
  const load = async () => ++calls;
  assert.equal(await cachePlayers(context, "list", load), 1);
  t.mock.timers.tick(299_000);
  assert.equal(await cachePlayers(context, "list", load), 1);
  t.mock.timers.tick(2_000);
  assert.equal(await cachePlayers(context, "list", load), 2);
});
