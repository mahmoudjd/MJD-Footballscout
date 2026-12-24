import assert from "node:assert/strict";
import { test } from "node:test";
import { ZodError } from "zod";
import type { AppContext } from "../../context/types";
import { createPlayer } from "./players.controller";

test("creating a player with invalid data is a validation error, not a server error", async () => {
  const context = {} as AppContext; // must be rejected before any database access
  for (const player of [undefined, null, "text", {}, { name: 5 }]) {
    await assert.rejects(createPlayer(context, player), ZodError);
  }
});
