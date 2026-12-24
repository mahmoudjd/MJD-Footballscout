import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { test } from "node:test";
import { AxiosError } from "axios";
import express from "express";
import winston from "winston";
import { z } from "zod";
import logger from "../logger/logger";
import { testRequest } from "../shared/test-request";
import { ApiError } from "./customErrors";
import { errorHandler, errorMessages, firstIssue } from "./error-handler";

const Input = z.object({ name: z.string({ message: "Enter a name" }) });
const externalError = Object.assign(new AxiosError("Request failed with status code 404"), { status: 404 });

const app = express();
app.use(express.json({ limit: 100 }));
app.post("/api-error", async () => { throw new ApiError(404, "Player not found"); });
app.post("/validate", async (req) => { Input.parse(req.body); });
app.post("/validate-text", errorMessages({ invalid: "Invalid link" }), async (req) => { Input.parse(req.body); });
app.post("/validate-issue", errorMessages({ invalid: firstIssue }), async (req) => { Input.parse(req.body); });
app.post("/crash", async () => { throw new Error("db password is hunter2"); });
app.post("/crash-text", errorMessages({ failed: "Login failed" }), async () => { throw new Error("db down"); });
app.post("/external", async () => { throw externalError; });
app.get("/players/:id", (_req, res) => { res.json({}); });
app.use(errorHandler);

const post = (path: string, body: unknown = {}) => testRequest(app, "POST", path, { body });

test("known errors keep their status and text", async () => {
  assert.deepEqual(await post("/api-error"), { status: 404, body: { error: "Player not found" } });
});

test("invalid input answers 400 with the details or the route's own text", async () => {
  const { status, body } = await post("/validate");
  assert.deepEqual([status, body.error, body.details[0].path], [400, "Invalid input", ["name"]]);
  assert.deepEqual(await post("/validate-text"), { status: 400, body: { error: "Invalid link" } });
  assert.deepEqual(await post("/validate-issue"), { status: 400, body: { error: "Enter a name" } });
});

test("unexpected errors answer 500 without internal details", async () => {
  assert.deepEqual(await post("/crash"), { status: 500, body: { error: "Internal server error" } });
  assert.deepEqual(await post("/crash-text"), { status: 500, body: { error: "Login failed" } });
});

test("a failed request to another service is not blamed on the client", async () => {
  assert.equal((await post("/external")).status, 500);
});

test("malformed requests answer 4xx as JSON and never reach the log", async (t) => {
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

  assert.deepEqual(await post("/validate", '{"password":hunter2}'), { status: 400, body: { error: "Invalid request" } });
  assert.equal((await post("/validate", { name: "x".repeat(200) })).status, 413);
  assert.equal((await testRequest(app, "GET", "/players/%E0%A4%A")).status, 400);
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(output, /request failed/);
  assert.doesNotMatch(output, /hunter2/);
});
