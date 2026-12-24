import React, { act } from "react";
import { createRoot } from "react-dom/client";
import LoginScreen from "@/src/app/(tabs)/auth/login";
import { AuthProvider } from "@/src/context/AuthContext";
import { router } from "expo-router";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

jest.mock("expo-router", () => ({
  Link: ({ children }) => children,
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useLocalSearchParams: () => ({}),
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/src/utils/useReducedMotion", () => ({ useReducedMotion: () => true }));
jest.mock("@/src/utils/googleAuth", () => ({}));
jest.mock("@/src/utils/authSessionStorage", () => ({
  loadAuthSession: jest.fn(async () => null),
  saveAuthSession: jest.fn(async () => {}),
}));

let host;
let root;
const reply = (status, body) =>
  global.fetch.mockResolvedValueOnce({ ok: status < 400, status, text: async () => JSON.stringify(body) });
const field = (label) => host.querySelector(`[aria-label="${label}"]`);
const type = (label, value) =>
  act(async () => {
    const input = field(label);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const press = (text) =>
  act(async () => {
    const label = [...host.querySelectorAll("div")].filter((node) => node.textContent === text).pop();
    label.click();
  });
const lastBody = () => JSON.parse(global.fetch.mock.lastCall[1].body);

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  global.fetch = jest.fn();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () =>
    root.render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <AuthProvider><LoginScreen /></AuthProvider>
      </SafeAreaInsetsContext.Provider>,
    ),
  );
  await type("Email address", "scout@example.com");
  await type("Password", "test-password");
  reply(202, { mfaRequired: true, mfaChallengeToken: "challenge" });
  await press("Sign in");
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

const CODE = "Authentication or recovery code";

test("asks for the code, survives a wrong one and then signs in", async () => {
  expect(field(CODE)).not.toBeNull();
  expect(field("Password")).toBeNull();
  expect(router.replace).not.toHaveBeenCalled();

  await type(CODE, "000000");
  reply(401, { error: "The authentication code is invalid", code: "MFA_CODE_INVALID" });
  await press("Verify & sign in");
  expect(host.textContent).toContain("The authentication code is invalid");
  expect(field(CODE)).not.toBeNull();

  await type(CODE, "123456");
  reply(200, { id: "1", name: "Scout", email: "scout@example.com", role: "user", accessToken: "a", refreshToken: "r" });
  await press("Verify & sign in");
  expect(lastBody()).toEqual({
    email: "scout@example.com",
    password: "test-password",
    mfaChallengeToken: "challenge",
    mfaCode: "123456",
  });
  expect(router.replace).toHaveBeenCalledWith("/");
});

test("an expired challenge returns to the password step", async () => {
  await type(CODE, "123456");
  reply(401, { error: "MFA challenge is invalid or expired", code: "MFA_CHALLENGE_INVALID" });
  await press("Verify & sign in");
  expect(host.textContent).toContain("Your sign-in attempt expired");
  expect(field("Password").value).toBe("test-password");
});

test("another account can be used instead", async () => {
  await press("Use another account");
  expect(field(CODE)).toBeNull();
  expect(field("Email address")).not.toBeNull();
});
