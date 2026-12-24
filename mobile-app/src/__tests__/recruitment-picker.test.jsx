import React, { act } from "react";
import { createRoot } from "react-dom/client";
import RecruitmentScreen from "@/src/screens/RecruitmentScreen";
import QueryProvider from "@/src/queries/QueryProvider";
import { AuthProvider } from "@/src/context/AuthContext";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

jest.mock("expo-router", () => ({
  Link: ({ children }) => children,
  router: {},
  useFocusEffect: (effect) => require("react").useEffect(effect, [effect]),
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("@/src/utils/useReducedMotion", () => ({ useReducedMotion: () => true }));
jest.mock("@/src/utils/authSessionStorage", () => ({
  loadAuthSession: jest.fn(async () => ({
    accessToken: "token",
    refreshToken: "refresh",
    expiresAt: Date.now() + 3_600_000,
  })),
  saveAuthSession: jest.fn(async () => {}),
}));

const saved = [
  { _id: "a", name: "Anna Keeper", position: "Goalkeeper", elo: 70 },
  { _id: "b", name: "Ben Back", position: "Defender", elo: 80 },
];
let host;
let root;
let created;
let failFor;

const wait = (ms) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));
const byLabel = (label) => document.querySelector(`[aria-label^="${label}"]`);
const press = (node) => act(async () => node.click());
const button = (text) =>
  [...document.querySelectorAll('[role="button"]')].filter((node) => node.textContent === text).pop();

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  created = [];
  failFor = "";
  global.fetch = jest.fn(async (url, options = {}) => {
    const path = url.replace(/^https?:\/\/[^/]+/, "");
    const body = options.body && JSON.parse(options.body);
    const reply = (value, status = 200) => ({
      ok: status < 400,
      status,
      text: async () => JSON.stringify(value),
    });
    if (path === "/recruitment/candidates" && !body) return reply([]);
    if (path === "/recruitment/candidates") {
      if (body.playerId === failFor) return reply({ error: "offline" }, 500);
      created.push([body.playerId, body.priority]);
      return reply({ ...body, _id: `candidate-${body.playerId}`, player: null });
    }
    if (path === "/watchlists") return reply([{ _id: "w", playerIds: ["a"] }]);
    if (path.startsWith("/search/transfermarkt"))
      return reply([{ transfermarktId: "9", name: "Cara New", position: "Forward" }]);
    if (path === "/players" && body) return reply({ ...body.data, _id: "c", name: "Cara New" });
    return reply(saved);
  });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () =>
    root.render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <AuthProvider>
          <QueryProvider><RecruitmentScreen /></QueryProvider>
        </AuthProvider>
      </SafeAreaInsetsContext.Provider>,
    ),
  );
  await wait(20);
  await press(button("Add players"));
  await wait(20);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

test("starts with watchlist players and adds saved and catalogue players with a priority", async () => {
  expect(byLabel("Anna Keeper")).toBeTruthy();
  expect(byLabel("Ben Back")).toBeNull();

  await press(button("From watchlists"));
  await press(byLabel("Ben Back"));
  await press([...document.querySelectorAll('[role="radio"]')].find((node) => node.textContent === "high"));

  const input = byLabel("Search players");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "cara");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await wait(400);
  await press(byLabel("Cara New"));
  await press(button("Add 2 players"));
  await wait(20);

  expect(created).toEqual([["b", "high"], ["c", "medium"]]);
});

test("a failed player stays selected for another attempt", async () => {
  await press(button("From watchlists"));
  await press(byLabel("Ben Back"));
  await press(byLabel("Anna Keeper"));
  failFor = "b";
  await press(button("Add 2 players"));
  await wait(20);
  expect(document.body.textContent).toContain("Ben Back could not be added");

  failFor = "";
  await press(button("Add player"));
  await wait(20);
  expect(created).toEqual([["a", "medium"], ["b", "medium"]]);
});
