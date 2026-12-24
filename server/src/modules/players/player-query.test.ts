import assert from "node:assert/strict";
import { test } from "node:test";
import { ObjectId } from "mongodb";
import type { AppContext } from "../../context/types";
import { ApiError } from "../../middleware/customErrors";
import { comparePlayers, getAdvancedPlayers } from "./player-query.controller";

const context = {
  players: { find: () => ({ toArray: async () => [] }) },
} as unknown as AppContext;

const hasStatus = (status: number) => (error: unknown) => error instanceof ApiError && error.status === status;

for (const field of ["Age", "Elo", "Value"]) {
  test(`advanced search rejects min${field} above max${field} with 400`, async () => {
    await assert.rejects(
      getAdvancedPlayers(context, { [`min${field}`]: "30", [`max${field}`]: "20" }),
      hasStatus(400),
    );
  });
}

test("compare answers invalid requests with 4xx instead of 500", async () => {
  const [a, b] = [new ObjectId().toHexString(), new ObjectId().toHexString()];
  await assert.rejects(comparePlayers(context, undefined), hasStatus(400));
  await assert.rejects(comparePlayers(context, {}), hasStatus(400));
  await assert.rejects(comparePlayers(context, { ids: a }), hasStatus(400));
  await assert.rejects(comparePlayers(context, { ids: `${a},nope` }), hasStatus(400));
  await assert.rejects(comparePlayers(context, { ids: `${a},${b}` }), hasStatus(404));
});
