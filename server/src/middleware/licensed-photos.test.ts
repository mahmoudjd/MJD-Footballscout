import assert from "node:assert/strict";
import { test } from "node:test";
import { licensedPhotosOnly } from "./licensed-photos";

test("only Wikimedia Commons photos leave the server", () => {
  const free = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Player.jpg";
  const send = (value: unknown) => JSON.parse(JSON.stringify(value, licensedPhotosOnly));
  assert.deepEqual(
    send({ players: [{ name: "A", image: "https://img.a.transfermarkt.technology/portrait/header/1.jpg" }, { image: free }] }),
    { players: [{ name: "A", image: "" }, { image: free }] },
  );
  // Local Wikipedia uploads are often used without a free licence.
  assert.deepEqual(send({ image: "https://upload.wikimedia.org/wikipedia/en/a/ab/Player.jpg" }), { image: "" });
});
