import assert from "node:assert/strict"
import test from "node:test"
import { moveItem } from "./move-item.ts"

test("an item takes the place of the target in both directions", () => {
  const items = ["a", "b", "c", "d"]
  assert.deepEqual(moveItem(items, "a", "c"), ["b", "c", "a", "d"])
  assert.deepEqual(moveItem(items, "d", "b"), ["a", "d", "b", "c"])
  assert.deepEqual(items, ["a", "b", "c", "d"])
})

test("unknown items and the same place change nothing", () => {
  const items = ["a", "b"]
  assert.equal(moveItem(items, "x", "a"), items)
  assert.equal(moveItem(items, "a", "x"), items)
  assert.equal(moveItem(items, "a", "a"), items)
})
