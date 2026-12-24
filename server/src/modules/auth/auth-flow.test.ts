import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { beforeEach, test } from "node:test";
import axios from "axios";
import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import type { AppContext } from "../../context/types";
import { errorHandler } from "../../middleware/error-handler";
import { testRequest } from "../../shared/test-request";
import createAuthRouter from "./auth.router";
import { createMfaSecret, encryptMfaSecret, generateTotp } from "./mfa";

/**
 * Runs whole sign-in flows against the real router, with an in-memory database
 * and without opening a port. Only the routes' behaviour is checked, so these
 * tests stay valid when the router is split up.
 */

const JWT_SECRET = "test-secret-with-enough-entropy";
const EMAIL = "scout@example.com";
const PASSWORD = "first-password";
const NEW_PASSWORD = "second-password";

type Doc = Record<string, any>;

/** Implements only the MongoDB operators the auth module uses and rejects all others. */
function collection() {
  const docs: Doc[] = [];
  const matches = (doc: Doc, filter: Doc): boolean =>
    Object.entries(filter).every(([key, expected]) => {
      if (key === "$or") return expected.some((option: Doc) => matches(doc, option));
      if (key === "trustedLoginContexts.fingerprint")
        return doc.trustedLoginContexts?.some((entry: Doc) => entry.fingerprint === expected);
      assert.ok(!/[$.]/.test(key), `unsupported filter ${key}`);
      if (expected instanceof ObjectId) return expected.equals(doc[key]);
      if (expected && typeof expected === "object") {
        const [[operator, value], ...others] = Object.entries(expected) as [string, any][];
        assert.equal(others.length, 0);
        if (operator === "$gt") return doc[key] > value;
        if (operator === "$ne") return doc[key] !== value;
        assert.fail(`unsupported operator ${operator}`);
      }
      return Array.isArray(doc[key]) ? doc[key].includes(expected) : doc[key] === expected;
    });
  const apply = (doc: Doc, update: Doc) => {
    for (const [operator, fields] of Object.entries(update) as [string, Doc][]) {
      for (const [key, value] of Object.entries(fields)) {
        if (operator === "$set" && key.startsWith("trustedLoginContexts.$.")) continue;
        else if (operator === "$set") doc[key] = value;
        else if (operator === "$unset") delete doc[key];
        else if (operator === "$inc") doc[key] = (doc[key] ?? 0) + value;
        else if (operator === "$pull") doc[key] = doc[key].filter((item: unknown) => item !== value);
        else if (operator === "$push") doc[key] = [...(doc[key] ?? []), ...value.$each];
        else assert.fail(`unsupported operator ${operator}`);
      }
    }
  };
  const find = (filter: Doc) => docs.find((doc) => matches(doc, filter));
  return {
    docs,
    async findOne(filter: Doc) {
      const doc = find(filter);
      return doc ? { ...doc } : null;
    },
    async insertOne(doc: Doc) {
      if (doc.email && docs.some((other) => other.email === doc.email))
        throw Object.assign(new Error("E11000 duplicate key"), { code: 11000 });
      const _id = new ObjectId();
      docs.push({ _id, ...doc });
      return { insertedId: _id };
    },
    async updateOne(filter: Doc, update: Doc) {
      const doc = find(filter);
      if (doc) apply(doc, update);
      return { modifiedCount: doc ? 1 : 0 };
    },
    async findOneAndUpdate(filter: Doc, update: Doc) {
      const doc = find(filter);
      if (doc) apply(doc, update);
      return doc ? { ...doc } : null;
    },
    async deleteOne(filter: Doc) {
      const index = docs.findIndex((doc) => matches(doc, filter));
      if (index >= 0) docs.splice(index, 1);
    },
    async deleteMany(filter: Doc) {
      docs.splice(0, docs.length, ...docs.filter((doc) => !matches(doc, filter)));
    },
  };
}

function setup() {
  const users = collection();
  const authSessions = collection();
  const content = {
    watchlists: collection(),
    shadowTeams: collection(),
    scoutingReports: collection(),
    recruitmentCandidates: collection(),
    recruitmentWorkspaces: collection(),
  };
  const server = express();
  server.use(express.json());
  server.use(
    createAuthRouter({
      config: { env: "development", clientUrl: "*" }, // returns the emailed links in the response
      users,
      authSessions,
      ...content,
    } as unknown as AppContext),
  );
  server.use(errorHandler);

  const request = (method: string, url: string, body?: unknown, accessToken?: string) =>
    testRequest(server, method, url, {
      body,
      headers: accessToken ? { authorization: `Bearer ${accessToken}` } : {},
    });

  return {
    users,
    authSessions,
    content,
    delete: (url: string, body?: unknown, accessToken?: string) => request("DELETE", url, body, accessToken),
    post: (url: string, body?: unknown, accessToken?: string) => request("POST", url, body, accessToken),
    get: (url: string, accessToken?: string) => request("GET", url, undefined, accessToken),
    login: (extra: Doc = {}) => request("POST", "/login", { email: EMAIL, password: PASSWORD, ...extra }),
    addUser: async (fields: Doc = {}) => {
      await users.insertOne({
        email: EMAIL,
        name: "Scout",
        role: "user",
        password: bcrypt.hashSync(PASSWORD, 4),
        isActive: true,
        emailVerifiedAt: new Date(),
        authVersion: 0,
        ...fields,
      });
      return users.docs[users.docs.length - 1];
    },
  };
}

const tokenOf = (link: string) => new URL(link).searchParams.get("token")!;

beforeEach(() => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.MFA_ENCRYPTION_KEY = Buffer.alloc(32, 1).toString("base64");
  process.env.GOOGLE_CLIENT_ID = "our-client";
  process.env.APPLE_CLIENT_ID = "our.app";
  delete process.env.RESEND_API_KEY; // never send real emails
});

test("register, verify the email, sign in and open the profile", async () => {
  const app = setup();
  const registered = await app.post("/register", { email: ` ${EMAIL.toUpperCase()} `, password: PASSWORD, name: "Scout" });
  assert.equal(registered.status, 201);
  assert.notEqual(app.users.docs[0].password, PASSWORD, "only the hash is stored");
  assert.equal((await app.post("/register", { email: EMAIL, password: PASSWORD, name: "Scout" })).status, 409);

  const blocked = await app.login();
  assert.deepEqual([blocked.status, blocked.body.code], [403, "EMAIL_NOT_VERIFIED"]);

  const token = tokenOf(registered.body.verificationUrl);
  assert.equal((await app.post("/verify-email", { token })).status, 200);
  assert.equal((await app.post("/verify-email", { token })).status, 400, "the link works once");

  const signedIn = await app.login();
  assert.equal(signedIn.status, 200);
  const profile = await app.get("/me", signedIn.body.accessToken);
  assert.deepEqual([profile.status, profile.body.email], [200, EMAIL]);
  assert.ok(!("password" in profile.body));
  assert.equal((await app.get("/me")).status, 401);
  assert.equal((await app.get("/me", signedIn.body.refreshToken)).status, 401, "a refresh token is no access token");
});

test("an expired verification link is rejected", async () => {
  const app = setup();
  const { body } = await app.post("/register", { email: EMAIL, password: PASSWORD, name: "Scout" });
  app.users.docs[0].emailVerificationExpiresAt = new Date(Date.now() - 1);
  assert.equal((await app.post("/verify-email", { token: tokenOf(body.verificationUrl) })).status, 400);
});

test("rejected sign-ins create no session and do not reveal whether an account exists", async () => {
  const app = setup();
  const user = await app.addUser();
  const wrongPassword = await app.login({ password: "wrong-password" });
  const unknownEmail = await app.login({ email: "nobody@example.com" });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(unknownEmail, wrongPassword);
  assert.equal((await app.login({ email: "no-email" })).status, 400);

  user.isActive = false;
  assert.equal((await app.login()).status, 403);
  user.isActive = true;
  delete user.password; // Google-only account
  assert.deepEqual(await app.login(), wrongPassword);
  assert.equal(app.authSessions.docs.length, 0);
});

test("a probe checks the password without signing in", async () => {
  const app = setup();
  const user = await app.addUser();
  assert.deepEqual(await app.login({ probe: true }), { status: 200, body: { mfaRequired: false } });
  assert.equal(app.authSessions.docs.length, 0);
  assert.equal(user.trustedLoginContexts, undefined);
});

test("repeated sign-in attempts are rate limited", async () => {
  const app = setup();
  for (let attempt = 0; attempt < 10; attempt++) assert.equal((await app.login()).status, 401);
  assert.equal((await app.login()).status, 429);
});

test("MFA sign-in needs a valid code and its own challenge", async () => {
  const app = setup();
  const secret = createMfaSecret();
  const user = await app.addUser({ mfaEnabled: true, mfaSecretEncrypted: encryptMfaSecret(secret) });

  const challenge = await app.login();
  assert.equal(challenge.status, 202);
  assert.deepEqual(Object.keys(challenge.body).sort(), ["mfaChallengeToken", "mfaRequired"], "no tokens yet");
  const { mfaChallengeToken } = challenge.body;
  assert.equal((await app.get("/me", mfaChallengeToken)).status, 401, "a challenge grants no access");

  const wrong = await app.login({ mfaChallengeToken, mfaCode: "not-a-code" });
  assert.deepEqual([wrong.status, wrong.body.code], [401, "MFA_CODE_INVALID"]);

  const sign = (claims: Doc, options: jwt.SignOptions = {}) =>
    jwt.sign({ userId: user._id.toString(), tokenType: "mfa", authVersion: 0, ...claims }, JWT_SECRET, options);
  for (const token of [
    sign({}, { expiresIn: -1 }),
    sign({ userId: new ObjectId().toString() }),
    sign({ tokenType: "access" }),
    sign({ authVersion: 1 }),
  ]) {
    const response = await app.login({ mfaChallengeToken: token, mfaCode: generateTotp(secret) });
    assert.deepEqual([response.status, response.body.code], [401, "MFA_CHALLENGE_INVALID"]);
  }
  assert.equal(app.authSessions.docs.length, 0);

  const signedIn = await app.login({ mfaChallengeToken, mfaCode: generateTotp(secret) });
  assert.equal(signedIn.status, 200);
  assert.equal((await app.get("/me", signedIn.body.accessToken)).status, 200);
});

test("MFA can be set up, used with a recovery code once and disabled", async () => {
  const app = setup();
  await app.addUser();
  const { accessToken } = (await app.login()).body;

  assert.equal((await app.post("/mfa/setup", { password: "wrong-password" }, accessToken)).status, 400);
  const { secret } = (await app.post("/mfa/setup", { password: PASSWORD }, accessToken)).body;
  assert.equal((await app.login()).status, 200, "MFA is not active before the first code");
  assert.equal((await app.post("/mfa/enable", { code: "not-a-code" }, accessToken)).status, 400);
  const enabled = await app.post("/mfa/enable", { code: generateTotp(secret) }, accessToken);
  assert.equal(enabled.status, 200);

  const { mfaChallengeToken } = (await app.login()).body;
  const mfaCode = enabled.body.recoveryCodes[0].toLowerCase();
  assert.equal((await app.login({ mfaChallengeToken, mfaCode })).status, 200);
  assert.equal((await app.login({ mfaChallengeToken, mfaCode })).status, 401, "a recovery code works once");

  const code = generateTotp(secret);
  assert.equal((await app.post("/mfa/disable", { code }, accessToken)).status, 400, "the password is required");
  assert.equal((await app.post("/mfa/disable", { code, password: PASSWORD }, accessToken)).status, 200);
  assert.equal((await app.login()).status, 200);
});

test("parallel sign-ins cannot share one recovery code", async () => {
  const app = setup();
  await app.addUser({
    mfaEnabled: true,
    mfaSecretEncrypted: encryptMfaSecret(createMfaSecret()),
    mfaRecoveryCodeHashes: ["ABCDE-12345", "FGHIJ-67890"].map((code) => bcrypt.hashSync(code, 4)),
  });
  const { mfaChallengeToken } = (await app.login()).body;
  const attempts = await Promise.all(
    [1, 2, 3].map(() => app.login({ mfaChallengeToken, mfaCode: "ABCDE-12345" })),
  );
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 401, 401]);
  assert.equal(app.authSessions.docs.length, 1);
  assert.equal((await app.login({ mfaChallengeToken, mfaCode: "FGHIJ-67890" })).status, 200, "other codes stay valid");
});

test("refreshing rotates the token and rejects stale, foreign and revoked ones", async () => {
  const app = setup();
  const user = await app.addUser();
  const first = (await app.login()).body;
  const refresh = (refreshToken?: string) => app.post("/refresh", { refreshToken });

  const second = await refresh(first.refreshToken);
  assert.equal(second.status, 200);
  assert.equal((await app.get("/me", second.body.accessToken)).status, 200);
  assert.equal((await refresh(first.refreshToken)).status, 200, "parallel refreshes are tolerated briefly");
  app.authSessions.docs[0].graceExpiresAt = new Date(Date.now() - 1);
  assert.equal((await refresh(first.refreshToken)).status, 401, "after that the old token is dead");

  assert.equal((await refresh()).status, 400);
  assert.equal((await app.post("/refresh")).status, 400, "no body at all");
  assert.equal((await refresh(first.accessToken)).status, 401);
  assert.equal((await refresh(jwt.sign({ userId: user._id.toString(), tokenType: "refresh" }, "other"))).status, 401);

  assert.equal((await app.post("/logout", { refreshToken: second.body.refreshToken })).status, 204);
  assert.equal((await refresh(second.body.refreshToken)).status, 401, "signed out");
});

test("a database outage while refreshing does not look like a revoked session", async (t) => {
  const app = setup();
  await app.addUser();
  const { refreshToken } = (await app.login()).body;
  const outage = t.mock.method(app.users, "findOne", async () => {
    throw new Error("db down");
  });

  // Clients sign out on 401, so only a token that is really dead may answer that.
  assert.equal((await app.post("/refresh", { refreshToken })).status, 500);
  outage.mock.restore();
  assert.equal((await app.post("/refresh", { refreshToken })).status, 200);
});

test("a deactivated account loses access at once", async () => {
  const app = setup();
  const user = await app.addUser();
  const { accessToken, refreshToken } = (await app.login()).body;
  user.isActive = false;
  assert.equal((await app.get("/me", accessToken)).status, 401);
  assert.equal((await app.post("/refresh", { refreshToken })).status, 401);
});

test("deleting an account removes all of its data and nobody else's", async (t) => {
  const app = setup();
  const user = await app.addUser();
  const other = await app.addUser({ email: "other@example.com" });
  for (const { _id } of [user, other])
    for (const docs of Object.values(app.content)) await docs.insertOne({ userId: _id.toString() });
  await app.login({ email: "other@example.com" });
  const { accessToken, refreshToken } = (await app.login()).body;

  assert.equal((await app.delete("/me", { password: PASSWORD })).status, 401);
  assert.equal((await app.delete("/me", { password: "wrong-password" }, accessToken)).status, 400);
  assert.equal((await app.delete("/me", undefined, accessToken)).status, 400);
  assert.equal(app.users.docs.length, 2);

  const outage = t.mock.method(app.content.watchlists, "deleteMany", async () => {
    throw new Error("db down");
  });
  assert.equal((await app.delete("/me", { password: PASSWORD }, accessToken)).status, 500);
  outage.mock.restore();
  assert.equal(app.users.docs.length, 2, "the account outlives a failed deletion");

  assert.equal((await app.delete("/me", { password: PASSWORD }, accessToken)).status, 200);
  const left = other._id.toString();
  assert.deepEqual(app.users.docs.map((doc) => doc._id.toString()), [left]);
  for (const { docs } of [app.authSessions, ...Object.values(app.content)])
    assert.deepEqual(docs.map((doc) => doc.userId), [left]);
  assert.equal((await app.get("/me", accessToken)).status, 401);
  assert.equal((await app.post("/refresh", { refreshToken })).status, 401);
  assert.equal((await app.login()).status, 401);
});

test("a Google account without a password can be deleted", async () => {
  const app = setup();
  const user = await app.addUser();
  const { accessToken } = (await app.login()).body;
  delete user.password;
  assert.equal((await app.delete("/me", {}, accessToken)).status, 200);
  assert.equal(app.users.docs.length, 0);
});

test("a password reset works once and ends every session", async () => {
  const app = setup();
  const user = await app.addUser();
  const { accessToken, refreshToken } = (await app.login()).body;

  const unknown = await app.post("/forgot-password", { email: "nobody@example.com" });
  const requested = await app.post("/forgot-password", { email: EMAIL });
  assert.deepEqual([unknown.status, unknown.body.message], [requested.status, requested.body.message]);
  const token = tokenOf(requested.body.resetUrl);
  assert.notEqual(user.passwordResetTokenHash, token, "only the hash is stored");

  assert.equal((await app.post("/reset-password", { token, newPassword: "short" })).status, 400);
  assert.equal((await app.post("/reset-password", { token, newPassword: NEW_PASSWORD })).status, 200);
  assert.equal(app.authSessions.docs.length, 0);
  assert.equal((await app.post("/reset-password", { token, newPassword: PASSWORD })).status, 400);

  assert.equal((await app.get("/me", accessToken)).status, 401);
  assert.equal((await app.post("/refresh", { refreshToken })).status, 401);
  assert.equal((await app.login()).status, 401);
  assert.equal((await app.login({ password: NEW_PASSWORD })).status, 200);
});

test("an expired reset link is rejected", async () => {
  const app = setup();
  const user = await app.addUser();
  const { body } = await app.post("/forgot-password", { email: EMAIL });
  user.passwordResetExpiresAt = new Date(Date.now() - 1);
  const response = await app.post("/reset-password", { token: tokenOf(body.resetUrl), newPassword: NEW_PASSWORD });
  assert.equal(response.status, 400);
  assert.equal((await app.login()).status, 200);
});

test("changing the password needs the current one and ends every session", async () => {
  const app = setup();
  await app.addUser();
  const { accessToken, refreshToken } = (await app.login()).body;
  const change = (currentPassword: string, newPassword: string) =>
    app.post("/change-password", { currentPassword, newPassword }, accessToken);

  assert.equal((await change("wrong-password", NEW_PASSWORD)).status, 400);
  assert.equal((await change(PASSWORD, PASSWORD)).status, 400);
  assert.equal((await change(PASSWORD, NEW_PASSWORD)).status, 200);
  assert.equal(app.authSessions.docs.length, 0);
  assert.equal((await app.get("/me", accessToken)).status, 401);
  assert.equal((await app.post("/refresh", { refreshToken })).status, 401);
  assert.equal((await app.login({ password: NEW_PASSWORD })).status, 200);
});

test("Google sign-in accepts only verified tokens issued for this app", async (t) => {
  const app = setup();
  const valid = { aud: "our-client", sub: "google-1", email: EMAIL, email_verified: "true", name: "Scout" };
  let answer: Doc = valid;
  t.mock.method(axios, "get", async () => ({ data: answer }));
  const signIn = () => app.post("/google-login", { idToken: "token" });

  answer = { ...valid, aud: "other-client" };
  assert.equal((await signIn()).status, 401);
  answer = { ...valid, email_verified: "false" };
  assert.equal((await signIn()).status, 401);
  assert.equal(app.users.docs.length, 0);

  answer = valid;
  const signedIn = await signIn();
  assert.equal(signedIn.status, 200);
  assert.equal((await app.get("/me", signedIn.body.accessToken)).status, 200);
  assert.equal((await signIn()).status, 200);
  assert.equal(app.users.docs.length, 1, "the second sign-in reuses the account");

  answer = { ...valid, sub: "google-2" };
  assert.equal((await signIn()).status, 409, "the email belongs to another Google account");
});

test("Apple sign-in accepts only genuine tokens for this app, and deleting the account revokes access", async (t) => {
  const app = setup();
  const apple = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const stranger = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const ourKey = generateKeyPairSync("ec", { namedCurve: "P-256" });
  process.env.APPLE_TEAM_ID = "team";
  process.env.APPLE_KEY_ID = "key";
  // Hosting dashboards store the line breaks as "\\n".
  process.env.APPLE_PRIVATE_KEY = ourKey.privateKey.export({ type: "pkcs8", format: "pem" }).toString().replace(/\n/g, "\\n");
  t.after(() => {
    for (const name of ["APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"]) delete process.env[name];
  });
  t.mock.method(axios, "get", async () => ({
    data: { keys: [{ ...apple.publicKey.export({ format: "jwk" }), kid: "apple-key" }] },
  }));
  const calls: [string, Doc][] = [];
  t.mock.method(axios, "post", async (url: string, form: URLSearchParams) => {
    calls.push([new URL(url).pathname, Object.fromEntries(form)]);
    return { data: { refresh_token: "apple-refresh" } };
  });
  const claims = { iss: "https://appleid.apple.com", aud: "our.app", sub: "apple-1", email: EMAIL, email_verified: true };
  const signIn = (changes: Doc = {}, key = apple.privateKey, expiresIn = 600) => {
    const payload = Object.fromEntries(Object.entries({ ...claims, ...changes }).filter(([, value]) => value !== undefined));
    const idToken = jwt.sign(payload, key, { algorithm: "RS256", keyid: "apple-key", expiresIn });
    return app.post("/apple-login", { idToken, authorizationCode: "code", name: "Alex" });
  };

  assert.equal((await signIn({}, stranger.privateKey)).status, 401, "signed by someone else");
  assert.equal((await signIn({ aud: "other.app" })).status, 401);
  assert.equal((await signIn({ iss: "https://example.com" })).status, 401);
  assert.equal((await signIn({}, apple.privateKey, -10)).status, 401, "expired");
  assert.equal((await app.post("/apple-login", { idToken: "garbage" })).status, 401);
  assert.equal((await signIn({ email_verified: "false" })).status, 400);
  assert.equal(app.users.docs.length, 0);
  calls.length = 0;

  const first = await signIn();
  assert.deepEqual([first.status, first.body.name], [200, "Alex"]);
  assert.equal((await signIn({ email: undefined, email_verified: undefined })).status, 200, "later tokens may lack the email");
  assert.equal(app.users.docs.length, 1);
  const profile = await app.get("/me", first.body.accessToken);
  assert.equal(profile.body.authProvider, "apple");
  assert.ok(!JSON.stringify([app.users.docs, profile.body]).includes("apple-refresh"), "stored encrypted only");
  assert.equal((await signIn({ sub: "apple-2" })).status, 409, "the email belongs to another Apple account");

  calls.length = 0;
  assert.equal((await app.delete("/me", {}, first.body.accessToken)).status, 200);
  assert.equal(app.users.docs.length, 0);
  const [[path, form]] = calls;
  assert.deepEqual([path, form.token, form.client_id], ["/auth/revoke", "apple-refresh", "our.app"]);
  const secret = jwt.verify(form.client_secret, ourKey.publicKey, { algorithms: ["ES256"], audience: claims.iss }) as Doc;
  assert.deepEqual([secret.iss, secret.sub], ["team", "our.app"]);
});

test("a failed Apple revocation does not block deleting the account", async (t) => {
  const app = setup();
  const user = await app.addUser();
  const { accessToken } = (await app.login()).body;
  Object.assign(user, { appleId: "apple-1", appleClientId: "our.app", appleRefreshTokenEncrypted: "broken" });
  const post = t.mock.method(axios, "post", async () => {
    throw new Error("Apple is down");
  });
  assert.equal((await app.delete("/me", { password: PASSWORD }, accessToken)).status, 200);
  assert.equal(app.users.docs.length, 0);
  assert.equal(post.mock.callCount(), 0);
});

test("related routes share one rate limit, so guessing cannot move on to the next route", async () => {
  const app = setup();
  await app.addUser();
  const { accessToken } = (await app.login()).body;
  const statuses = async (url: string, times: number, body?: unknown) => {
    const results = [];
    for (let i = 0; i < times; i++) results.push((await app.post(url, body, accessToken)).status);
    return results;
  };

  await statuses("/login", 9, {});
  for (const url of ["/login", "/google-login", "/apple-login", "/verify-email", "/reset-password"])
    assert.deepEqual(await statuses(url, 1, {}), [429], url);

  await statuses("/forgot-password", 5, {});
  assert.deepEqual(await statuses("/resend-verification", 1, {}), [429]);

  await statuses("/change-password", 10, {});
  for (const url of ["/mfa/setup", "/mfa/enable", "/mfa/disable"])
    assert.deepEqual(await statuses(url, 1, {}), [429], url);

  assert.deepEqual(await statuses("/register", 1, {}), [400], "registering has its own limit");
});
