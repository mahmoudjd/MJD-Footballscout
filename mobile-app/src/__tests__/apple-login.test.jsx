import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Platform } from "react-native";
import * as Apple from "expo-apple-authentication";
import AppleLoginButton from "@/src/components/auth/AppleLoginButton";

const mockLogin = jest.fn(async () => {});
jest.mock("@/src/context/AuthContext", () => ({
  useAuth: () => ({ isAuthLoading: false, loginWithApple: mockLogin }),
}));
jest.mock("expo-apple-authentication", () => ({
  signInAsync: jest.fn(),
  AppleAuthenticationButton: ({ onPress }) => <button onClick={onPress} />,
  AppleAuthenticationScope: {},
  AppleAuthenticationButtonType: {},
  AppleAuthenticationButtonStyle: {},
}));

const events = { onStart: jest.fn(), onSuccess: jest.fn(), onError: jest.fn() };
let host;
let root;
const render = () => act(async () => root.render(<AppleLoginButton {...events} />));
const press = () => act(async () => host.querySelector("button").click());

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.clearAllMocks();
  Platform.OS = "ios";
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  Platform.OS = "web";
});

test("only iOS shows the button", async () => {
  Platform.OS = "android";
  await render();
  expect(host.querySelector("button")).toBeNull();
});

test("sends the token, code and name to the server", async () => {
  Apple.signInAsync.mockResolvedValue({
    identityToken: "token",
    authorizationCode: "code",
    fullName: { givenName: "Alex", familyName: "Morgan" },
  });
  await render();
  await press();
  expect(mockLogin).toHaveBeenCalledWith({ idToken: "token", authorizationCode: "code", name: "Alex Morgan" });
  expect(events.onSuccess).toHaveBeenCalled();
});

test("cancelling is no error, a rejected sign-in is", async () => {
  await render();
  Apple.signInAsync.mockRejectedValueOnce(Object.assign(new Error("canceled"), { code: "ERR_REQUEST_CANCELED" }));
  await press();
  expect(events.onError).not.toHaveBeenCalled();

  Apple.signInAsync.mockResolvedValueOnce({ identityToken: "token", authorizationCode: null, fullName: null });
  mockLogin.mockRejectedValueOnce(new Error("Apple login is not configured"));
  await press();
  expect(events.onError).toHaveBeenCalledWith("Apple login is not configured");
  expect(events.onSuccess).not.toHaveBeenCalled();
});
