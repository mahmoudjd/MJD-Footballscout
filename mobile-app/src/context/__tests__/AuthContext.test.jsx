import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import { ApiError, loginUser, refreshAccessToken } from "@/src/apiServices";
import { loadAuthSession, saveAuthSession } from "@/src/utils/authSessionStorage";

jest.mock("@/src/apiServices", () => ({
  ApiError: jest.requireActual("@/src/apiServices").ApiError,
  loginUser: jest.fn(),
  refreshAccessToken: jest.fn(),
}));
jest.mock("@/src/utils/authSessionStorage", () => ({
  loadAuthSession: jest.fn(async () => null),
  saveAuthSession: jest.fn(async () => {}),
}));

const credentials = { email: "scout@example.com", password: "test-password" };
const tokens = { id: "1", name: "Scout", email: credentials.email, role: "user", accessToken: "access", refreshToken: "refresh" };
let auth;

function Probe() {
  auth = useAuth();
  return null;
}

const start = () =>
  act(async () => createRoot(document.createElement("div")).render(<AuthProvider><Probe /></AuthProvider>));

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  await start();
});

test("an MFA challenge creates no session until the code is confirmed", async () => {
  loginUser.mockResolvedValueOnce({ mfaRequired: true, mfaChallengeToken: "challenge" });
  let result;
  await act(async () => { result = await auth.login(credentials); });

  expect(result).toEqual({ mfaChallengeToken: "challenge" });
  expect(auth.session).toBeNull();
  expect(saveAuthSession).not.toHaveBeenCalled();

  loginUser.mockResolvedValueOnce(tokens);
  const confirmed = { ...credentials, mfaCode: "123456", mfaChallengeToken: "challenge" };
  await act(async () => { result = await auth.login(confirmed); });

  expect(loginUser).toHaveBeenLastCalledWith(confirmed);
  expect(result).toEqual({});
  expect(auth.isAuthenticated).toBe(true);
  expect(saveAuthSession).toHaveBeenCalledWith(expect.objectContaining({ accessToken: "access" }));
});

test("a login without MFA signs in directly", async () => {
  loginUser.mockResolvedValueOnce(tokens);
  await act(async () => { await auth.login(credentials); });
  expect(auth.isAuthenticated).toBe(true);
});

const expired = { ...tokens, expiresAt: 0 };

test.each([
  ["offline", 0],
  ["server error", 500],
])("a failed refresh keeps the session: %s", async (_name, status) => {
  loadAuthSession.mockResolvedValueOnce(expired);
  refreshAccessToken.mockRejectedValue(new ApiError("failed", status));
  await start();
  expect(auth.isAuthReady).toBe(true);
  expect(auth.session).toEqual(expired);

  await act(async () => { expect(await auth.refreshSession()).toBeNull(); });
  expect(auth.session).toEqual(expired);
  expect(saveAuthSession).not.toHaveBeenCalled();

  refreshAccessToken.mockResolvedValueOnce({ accessToken: "new", refreshToken: "new-refresh", role: "user" });
  await act(async () => { await auth.refreshSession(); });
  expect(auth.session).toMatchObject({ accessToken: "new", refreshToken: "new-refresh" });
});

test("a session the server rejects is signed out, at app start and later", async () => {
  const rejected = new ApiError("Session is no longer valid", 401);
  loadAuthSession.mockResolvedValueOnce(expired);
  refreshAccessToken.mockRejectedValueOnce(rejected);
  await start();
  expect(auth.session).toBeNull();
  expect(saveAuthSession).toHaveBeenLastCalledWith(null);

  loginUser.mockResolvedValueOnce(tokens);
  await act(async () => { await auth.login(credentials); });
  refreshAccessToken.mockRejectedValueOnce(rejected);
  await act(async () => { expect(await auth.refreshSession()).toBeNull(); });
  expect(auth.session).toBeNull();
  expect(saveAuthSession).toHaveBeenLastCalledWith(null);
});
