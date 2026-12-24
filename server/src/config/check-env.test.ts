import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEnv } from "./check-env";

const valid = {
  NODE_ENV: "production",
  MONGOURI: "mongodb://localhost/test",
  JWT_SECRET: "a-test-secret-with-32-characters",
  CLIENT_URL: "https://example.com",
  GOOGLE_CLIENT_ID: "client",
  APPLE_CLIENT_ID: "app",
  APPLE_TEAM_ID: "team",
  APPLE_KEY_ID: "key",
  APPLE_PRIVATE_KEY: "private",
  RESEND_API_KEY: "key",
  EMAIL_FROM: "Scout <no-reply@example.com>",
  MFA_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
  PROXY_SHARED_SECRET: "shared",
};

/** Names of the variables that are warned about. */
function warnedAbout(changes: Record<string, string | undefined>) {
  process.env = Object.fromEntries(
    Object.entries({ ...valid, ...changes }).filter(([, value]) => value !== undefined),
  );
  return checkEnv().map((warning) => warning.split(" ")[0]);
}

test("a complete configuration has no warnings", () => {
  assert.deepEqual(warnedAbout({}), []);
  assert.deepEqual(warnedAbout({ PORT: "8080", TRUST_PROXY_HOPS: "1" }), []);
});

test("the server refuses to start without its two required settings and names both", () => {
  assert.throws(() => warnedAbout({ MONGOURI: undefined, JWT_SECRET: "" }), /MONGOURI, JWT_SECRET/);
});

test("wrong values are reported without revealing them", () => {
  const wrong = {
    JWT_SECRET: "hunter2",
    CLIENT_URL: "https://example.com/",
    MFA_ENCRYPTION_KEY: "hunter2",
    TRUST_PROXY_HOPS: "",
    PORT: "hunter2",
  };
  assert.deepEqual(warnedAbout(wrong).sort(), Object.keys(wrong).sort());
  assert.doesNotMatch(checkEnv().join(), /hunter2/);
});

test("switched-off features are reported in production only", () => {
  const off = {
    CLIENT_URL: undefined,
    GOOGLE_CLIENT_ID: "",
    APPLE_CLIENT_ID: "",
    RESEND_API_KEY: undefined,
    MFA_ENCRYPTION_KEY: "",
    PROXY_SHARED_SECRET: undefined,
  };
  assert.deepEqual(warnedAbout(off).sort(), Object.keys(off).sort());
  assert.deepEqual(warnedAbout({ APPLE_KEY_ID: "" }), ["APPLE_PRIVATE_KEY,"]);
  assert.deepEqual(warnedAbout({ ...off, NODE_ENV: "development" }), []);
  assert.deepEqual(warnedAbout({ NODE_ENV: undefined }), ["NODE_ENV"]);
});
