import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { test } from "node:test";
import winston from "winston";
import logger from "./logger";

test("logged errors keep their stack trace but not their other fields", async (t) => {
  let output = "";
  const transport = new winston.transports.Stream({
    stream: new Writable({
      write(chunk, _encoding, done) {
        output += chunk;
        done();
      },
    }),
  });
  logger.add(transport);
  t.after(() => logger.remove(transport));

  const error = Object.assign(new Error("boom"), { config: { apiKey: "secret-value" } });
  logger.error("Login failed", error);
  await new Promise((resolve) => setImmediate(resolve));

  assert.match(output, /Login failed boom/);
  assert.match(output, /at .*logger\.test\.ts/);
  assert.doesNotMatch(output, /secret-value/);
});
