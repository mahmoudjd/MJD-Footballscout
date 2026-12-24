import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Alert } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { AuthProvider } from "@/src/context/AuthContext";
import QueryProvider from "@/src/queries/QueryProvider";
import ProfileScreen from "@/src/screens/ProfileScreen";
import { saveAuthSession } from "@/src/utils/authSessionStorage";

jest.mock("expo-router", () => ({ Link: ({ children }) => children, router: {}, usePathname: () => "/account" }));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("expo-linear-gradient", () => ({ LinearGradient: ({ children }) => children }));
jest.mock("@/src/components/ui/QrCode", () => () => null);
jest.mock("@/src/utils/useReducedMotion", () => ({ useReducedMotion: () => true }));
jest.mock("@/src/utils/authSessionStorage", () => ({
  canUseBiometrics: () => false,
  isBiometricEnabled: async () => false,
  loadAuthSession: jest.fn(async () => ({
    id: "user-1",
    name: "Max",
    accessToken: "old",
    refreshToken: "refresh",
    expiresAt: Date.now() + 3_600_000,
  })),
  saveAuthSession: jest.fn(async () => {}),
}));

let answers;
let sent;
let host;
let root;

const wait = (ms = 20) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));
const text = () => host.textContent;
const pressable = (label) =>
  [...host.querySelectorAll('[role="button"], [role="tab"]')].find((node) => node.textContent === label);
const press = async (label) => {
  await act(async () => pressable(label).click());
  await wait();
};
const type = (placeholder, value) =>
  act(async () => {
    const input = host.querySelector(`[placeholder="${placeholder}"]`);
    const { prototype } = input.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const chooseInAlert = async (option) => {
  const options = Alert.alert.mock.lastCall[2];
  await act(async () => options.find((item) => item.text === option).onPress?.());
  await wait();
};

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  saveAuthSession.mockClear();
  sent = [];
  answers = {
    "GET /auth/me": () => ({
      id: "user-1",
      name: "Max",
      email: "max@mjd.test",
      role: "user",
      authProvider: "credentials",
      emailVerified: true,
      securityEmailsEnabled: true,
      onboardingEmailsEnabled: true,
      mfaEnabled: false,
    }),
  };
  global.fetch = jest.fn(async (url, { method = "GET", body, headers } = {}) => {
    const key = `${method} ${url.replace(/^https?:\/\/[^/]+/, "")}`;
    const input = body && JSON.parse(body);
    if (method !== "GET") sent.push([key, input]);
    const token = new Headers(headers).get("Authorization");
    const [value, status = 200] = [answers[key]?.(input, token) ?? {}].flat();
    return { ok: status < 400, status, text: async () => JSON.stringify(value) };
  });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () =>
    root.render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <AuthProvider>
          <QueryProvider><ProfileScreen /></QueryProvider>
        </AuthProvider>
      </SafeAreaInsetsContext.Provider>,
    ),
  );
  await wait();
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  jest.restoreAllMocks();
});

test("a changed password is checked first and then signs out", async () => {
  await press("Security");
  await type("Enter your current password", "old-password");
  await type("Create a strong password", "New-password1");
  await type("Repeat your new password", "different");
  await press("Change password & sign out");
  expect(text()).toContain("New passwords do not match.");
  expect(sent).toEqual([]);

  answers["POST /auth/change-password"] = () => [{ error: "Wrong password" }, 400];
  await type("Repeat your new password", "New-password1");
  await press("Change password & sign out");
  expect(text()).toContain("Wrong password");

  answers["POST /auth/change-password"] = () => ({ message: "ok" });
  await press("Change password & sign out");
  expect(sent.at(-1)[1]).toEqual({ currentPassword: "old-password", newPassword: "New-password1" });
  await chooseInAlert("OK");
  expect(saveAuthSession).toHaveBeenLastCalledWith(null);
});

test("recovery codes stay visible after switching tabs until they are confirmed", async () => {
  answers["POST /auth/mfa/setup"] = () => ({ secret: "SECRET", otpAuthUrl: "otpauth://x" });
  answers["POST /auth/mfa/enable"] = () => ({ message: "ok", recoveryCodes: ["AAAA-1", "BBBB-2"] });
  await type("Confirm your password", "password");
  await press("Set up authenticator");
  expect(text()).toContain("SECRET");
  await type("123456", "12a3456");
  await press("Verify & enable MFA");
  expect(sent.at(-1)).toEqual(["POST /auth/mfa/enable", { code: "123456" }]);
  expect(text()).toContain("AAAA-1");

  await press("Security");
  await press("Overview");
  expect(text()).toContain("BBBB-2");
  await press("Done — codes saved");
  expect(text()).toContain("MFA is active.");
});

test("the account is only deactivated after confirming", async () => {
  await press("Account");
  await press("Deactivate my account");
  expect(text()).toContain("Enter your current password before");
  expect(Alert.alert).not.toHaveBeenCalled();

  await type("Confirm with your password", "password");
  await type("Tell us why you are leaving", " bye ");
  await press("Deactivate my account");
  await chooseInAlert("Cancel");
  expect(sent).toEqual([]);

  await chooseInAlert("Deactivate");
  expect(sent[0]).toEqual(["DELETE /auth/me", { password: "password", reason: "bye" }]);
  expect(saveAuthSession).toHaveBeenLastCalledWith(null);
});

test("renaming keeps a token that was refreshed meanwhile", async () => {
  answers["POST /auth/refresh"] = () => ({ accessToken: "new", refreshToken: "new-refresh" });
  answers["PATCH /auth/me"] = (input, token) =>
    token === "Bearer new" ? { name: input.name } : [{ error: "expired" }, 401];
  await type("Example: Alex Morgan", "Moritz");
  await press("Save changes");
  expect(saveAuthSession).toHaveBeenLastCalledWith(
    expect.objectContaining({ name: "Moritz", accessToken: "new", refreshToken: "new-refresh" }),
  );
});

test("an email preference that cannot be saved is switched back", async () => {
  answers["PATCH /auth/notification-preferences"] = () => [{ error: "offline" }, 400];
  const toggle = () => host.querySelector('input[type="checkbox"]');
  expect(toggle().checked).toBe(true);
  await act(async () => toggle().click());
  await wait();
  expect(sent.at(-1)[1]).toEqual({ securityEmailsEnabled: false });
  expect(toggle().checked).toBe(true);
});
