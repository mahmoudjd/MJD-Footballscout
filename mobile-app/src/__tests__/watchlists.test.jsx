import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Alert } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import QueryProvider from "@/src/queries/QueryProvider";
import WatchlistsScreen from "@/src/screens/WatchlistsScreen";

let mockFocus;
jest.mock("expo-router", () => ({
  Link: ({ children }) => children,
  router: {},
  useSegments: () => ["(tabs)", "account"],
  useFocusEffect: (effect) => {
    mockFocus = effect;
    require("react").useEffect(effect, [effect]);
  },
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("@/src/components/ui/FeatureGuide", () => () => null);
jest.mock("@/src/utils/useReducedMotion", () => ({ useReducedMotion: () => true }));
jest.mock("@/src/utils/authSessionStorage", () => ({
  loadAuthSession: jest.fn(async () => ({
    id: "user-1",
    accessToken: "token",
    refreshToken: "refresh",
    expiresAt: Date.now() + 3_600_000,
  })),
  saveAuthSession: jest.fn(async () => {}),
}));

const names = { a: "Anna", b: "Ben", c: "Cara" };
const player = (id) => ({ _id: id, name: names[id], position: "Defender", elo: 70 });
let lists;
let failing;
let auth;
let host;
let root;

const wait = (ms = 20) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));
const all = (label) => [...document.querySelectorAll(`[aria-label^="${label}"]`)];
const press = async (node) => {
  await act(async () => node.click());
  await wait();
};
const button = (text) =>
  [...document.querySelectorAll('[role="button"]')].filter((node) => node.textContent === text).pop();
const text = () => host.textContent;
/** The names in the order they are shown. */
const shown = () =>
  Object.values(names)
    .filter((name) => text().includes(name))
    .sort((a, b) => text().indexOf(a) - text().indexOf(b));

function Probe() {
  auth = useAuth();
  return null;
}

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  failing = false;
  // "gone" was deleted from the database but is still on the list.
  lists = [
    { _id: "w1", name: "Summer", playerIds: ["a", "gone", "b"] },
    { _id: "w2", name: "Winter", playerIds: ["c"] },
  ];
  global.fetch = jest.fn(async (url, { method = "GET", body } = {}) => {
    const reply = (value, status = 200) => ({
      ok: status < 400,
      status,
      text: async () => JSON.stringify(value),
    });
    const [, resource, id, , playerId] = url.replace(/^https?:\/\/[^/]+/, "").split("/");
    const input = body && JSON.parse(body);
    if (resource === "players") return reply(["a", "b", "c"].map(player));
    if (failing) return reply({ error: "Not possible" }, 400);
    const list = lists.find((item) => item._id === id);
    if (!id && method === "POST") {
      lists.push({ _id: "w3", playerIds: [], ...input });
      return reply(lists.at(-1));
    }
    if (!id) return reply(lists.map((item) => ({ ...item, playerCount: item.playerIds.length })));
    if (!list) return reply({ error: "Not found" }, 404);
    if (method === "PUT") list.playerIds = input.playerIds;
    if (method === "POST") list.playerIds = [...list.playerIds, ...input.playerIds];
    if (method === "DELETE" && playerId)
      list.playerIds = list.playerIds.filter((item) => item !== playerId);
    else if (method === "DELETE") lists = lists.filter((item) => item !== list);
    return reply({ ...list, players: list.playerIds.filter((item) => names[item]).map(player) });
  });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () =>
    root.render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <AuthProvider>
          <Probe />
          <QueryProvider><WatchlistsScreen /></QueryProvider>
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

test("players can be sorted, removed and added", async () => {
  expect(shown()).toEqual(["Anna", "Ben"]);

  await press(button("Edit list"));
  await press(all("Move down")[0]);
  expect(lists[0].playerIds).toEqual(["b", "gone", "a"]);
  expect(shown()).toEqual(["Ben", "Anna"]);

  await press(all("Remove player")[0]);
  expect(shown()).toEqual(["Anna"]);

  await press(button("Add players"));
  await press(all("Ben,")[0]);
  await press(all("Cara,")[0]);
  global.fetch.mockClear();
  await press(button("Add 2 players"));
  expect(global.fetch.mock.calls.filter(([, options]) => options?.method === "POST")).toHaveLength(1);
  expect(lists[0].playerIds).toEqual(["gone", "a", "b", "c"]);
  expect(shown()).toEqual(["Anna", "Ben", "Cara"]);
});

test("a new watchlist opens and after deleting it the first one is shown", async () => {
  await press(all("Winter")[0]);
  expect(shown()).toEqual(["Cara"]);

  await press(all("New watchlist")[0]);
  const input = document.querySelector('[placeholder="Watchlist name"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Trial");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press(button("Create watchlist"));
  expect(text()).toContain("No players in this watchlist.");

  await press(button("Edit list"));
  await press(all("Delete watchlist")[0]);
  const [, , options] = Alert.alert.mock.lastCall;
  await act(async () => options.find((option) => option.text === "Delete").onPress());
  await wait();
  expect(lists.map((item) => item.name)).toEqual(["Summer", "Winter"]);
  expect(shown()).toEqual(["Anna", "Ben"]);
});

test("a failed change is reported and changes nothing", async () => {
  failing = true;
  await press(button("Edit list"));
  await press(all("Move down")[0]);
  expect(Alert.alert).toHaveBeenCalledWith("Error", "Not possible");
  expect(shown()).toEqual(["Anna", "Ben"]);
});

test("coming back to the screen shows changes made elsewhere", async () => {
  lists[0].playerIds = ["c"];
  await act(async () => mockFocus());
  await wait();
  expect(shown()).toEqual(["Cara"]);
});

test("another account never sees the lists of the previous one", async () => {
  global.fetch.mockImplementation(() => new Promise(() => {}));
  await act(async () => auth.updateSession({ id: "user-2" }));
  expect(shown()).toEqual([]);
  expect(text()).not.toContain("Summer");
});
