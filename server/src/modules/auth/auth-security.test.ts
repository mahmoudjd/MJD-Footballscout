import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import type { AppContext } from "../../context/types";
import { testRequest } from "../../shared/test-request";
import { linkProviderAccount } from "./auth.controller";
import createAuthRouter from "./auth.router";
import type { User } from "./user.model";

const jwtSecret = "test-secret-with-enough-entropy";
const google = { email: "scout@example.com", name: "Scout", provider: "google" as const, id: "google-1" };

function account(overrides: Partial<User> = {}): User {
  return {
    _id: new ObjectId(),
    email: google.email,
    name: "Scout",
    role: "user",
    password: "stored-hash",
    authProvider: "credentials",
    authVersion: 0,
    createdAt: new Date(),
    ...overrides,
  };
}

async function link(user: User) {
  let update: any;
  const revoked: string[] = [];
  const context = {
    users: {
      findOneAndUpdate: async (_filter: unknown, value: unknown) => {
        update = value;
        return user;
      },
    },
    authSessions: {
      deleteMany: async ({ userId }: { userId: string }) => revoked.push(userId),
    },
  } as unknown as AppContext;
  await linkProviderAccount(context, user, google);
  return { update, revoked };
}

/** Runs one POST against the real router, without opening a port. */
function post(env: string, path: string, body: unknown, collections: object) {
  process.env.JWT_SECRET = jwtSecret;
  delete process.env.RESEND_API_KEY;
  const app = express();
  app.use(express.json());
  app.use(createAuthRouter({ config: { env }, ...collections } as unknown as AppContext));
  return testRequest(app, "POST", path, { body });
}

test("linking Google to an unverified account drops the untrusted password and MFA", async () => {
  const user = account({ emailVerificationRequired: true });
  const { update, revoked } = await link(user);
  assert.ok("password" in update.$unset);
  assert.ok("mfaEnabled" in update.$unset);
  assert.ok("passwordResetTokenHash" in update.$unset);
  assert.equal(update.$set.authProvider, "google");
  assert.deepEqual(update.$inc, { authVersion: 1 });
  assert.deepEqual(revoked, [user._id.toString()]);
});

test("linking Google to a verified account keeps its password and sessions", async () => {
  const { update, revoked } = await link(account({ emailVerifiedAt: new Date() }));
  assert.equal(update.$unset, undefined);
  assert.equal(update.$inc, undefined);
  assert.equal(update.$set.authProvider, undefined);
  assert.deepEqual(revoked, []);
});

test("linking a second provider keeps the first one as the account's sign-in method", async () => {
  const user = account({ emailVerifiedAt: new Date(), password: undefined, authProvider: "apple", appleId: "apple-1" });
  const { update } = await link(user);
  assert.equal(update.$set.googleId, "google-1");
  assert.equal(update.$set.authProvider, undefined);
});

test("reset links are only returned in explicit development environments", async () => {
  const users = { findOne: async () => account(), updateOne: async () => ({}) };
  for (const [env, exposed] of [
    ["development", true],
    ["local", true],
    ["production", false],
    ["staging", false],
    ["", false],
  ] as const) {
    const response = await post(env, "/forgot-password", { email: google.email }, { users });
    assert.equal(response.status, 200);
    assert.equal("resetUrl" in response.body, exposed, `env "${env}"`);
  }
});

test("logout revokes exactly the session of a valid refresh token", async () => {
  const deleted: any[] = [];
  const collections = {
    authSessions: { deleteOne: async (filter: unknown) => deleted.push(filter) },
  };
  const sign = (tokenType: string, secret = jwtSecret) =>
    jwt.sign({ userId: "user-1", tokenType, sid: "session-1" }, secret);

  const send = (body: unknown) => post("production", "/logout", body, collections);
  assert.equal((await send({ refreshToken: sign("refresh") })).status, 204);
  assert.equal(deleted.length, 1);
  assert.equal(deleted[0].userId, "user-1");

  await send({ refreshToken: sign("access") });
  await send({ refreshToken: sign("refresh", "some-other-secret") });
  assert.equal((await send({})).status, 400);
  assert.equal(deleted.length, 1, "other or forged tokens revoke nothing");
});
