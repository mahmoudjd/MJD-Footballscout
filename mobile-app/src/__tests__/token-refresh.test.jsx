import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { requestJson } from "@/src/api/client";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";
import { loadAuthSession } from "@/src/utils/authSessionStorage";

jest.mock("@/src/utils/authSessionStorage", () => ({
  loadAuthSession: jest.fn(),
  saveAuthSession: jest.fn(async () => {}),
}));

let auth;
let authorized;
let server;
let root;

function Probe() {
  auth = useAuth();
  authorized = useAuthorizedRequest();
  return null;
}

const load = (path) => authorized((accessToken) => requestJson(path, { accessToken }));
const run = async (work) => {
  let result;
  await act(async () => {
    result = await work();
  });
  return result;
};

/** Like the real API: every refresh token works only once. */
beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  server = { access: "access-1", refresh: "refresh-1", refreshes: 0, slow: null };
  global.fetch = jest.fn(async (url, options) => {
    const reply = (status, body) => ({
      ok: status < 400,
      status,
      text: async () => JSON.stringify(body),
    });
    if (url.endsWith("/auth/refresh")) {
      if (JSON.parse(options.body).refreshToken !== server.refresh)
        return reply(401, { error: "Session is no longer valid" });
      server.refreshes += 1;
      server.access = `access-new-${server.refreshes}`;
      server.refresh = `refresh-new-${server.refreshes}`;
      return reply(200, { accessToken: server.access, refreshToken: server.refresh, role: "user" });
    }
    const valid = options.headers.get("Authorization") === `Bearer ${server.access}`;
    if (url.endsWith("/slow")) await server.slow;
    if (url.endsWith("/broken")) return reply(500, { error: "broken" });
    return valid ? reply(200, "data") : reply(401, { error: "Invalid token" });
  });
  loadAuthSession.mockResolvedValue({
    accessToken: "access-1",
    refreshToken: "refresh-1",
    expiresAt: Date.now() + 3_600_000,
  });
  root = createRoot(document.createElement("div"));
  await run(() => root.render(<AuthProvider><Probe /></AuthProvider>));
});

afterEach(() => act(async () => root.unmount()));

test("a rejected token is refreshed once and used from then on", async () => {
  server.access = "expired-on-server";
  expect(await run(() => load("/a"))).toBe("data");
  expect(await run(() => load("/b"))).toBe("data");
  expect(server.refreshes).toBe(1);
});

test("requests that fail at the same time share one refresh", async () => {
  server.access = "expired-on-server";
  expect(await run(() => Promise.all([load("/a"), load("/b")]))).toEqual(["data", "data"]);
  expect(server.refreshes).toBe(1);
});

test("a slow request that fails after the refresh does not sign the user out", async () => {
  server.access = "expired-on-server";
  let release;
  server.slow = new Promise((resolve) => { release = resolve; });
  const slow = load("/slow");
  await run(() => load("/a"));
  release();
  expect(await run(() => slow)).toBe("data");
  expect(auth.isAuthenticated).toBe(true);
});

test("other errors do not refresh the token", async () => {
  await run(() => expect(load("/broken")).rejects.toMatchObject({ status: 500 }));
  expect(server.refreshes).toBe(0);
});

test("a session the server no longer knows ends in a sign-out", async () => {
  server.access = "expired-on-server";
  server.refresh = "revoked";
  await run(() => expect(load("/a")).rejects.toMatchObject({ status: 401 }));
  expect(auth.isAuthenticated).toBe(false);
});
