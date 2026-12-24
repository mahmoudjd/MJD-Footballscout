import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import { loginUser } from "@/src/apiServices";
import { saveAuthSession } from "@/src/utils/authSessionStorage";

jest.mock("@/src/apiServices", () => ({ loginUser: jest.fn() }));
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

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  await act(async () => createRoot(document.createElement("div")).render(<AuthProvider><Probe /></AuthProvider>));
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
