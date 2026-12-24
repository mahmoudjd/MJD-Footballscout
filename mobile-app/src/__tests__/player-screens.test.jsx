import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Alert } from "react-native";
import { PaperProvider } from "react-native-paper";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import SearchScreen from "@/src/app/(tabs)/search/index";
import PlayerList from "@/src/components/PlayerList";
import { AuthProvider } from "@/src/context/AuthContext";
import QueryProvider from "@/src/queries/QueryProvider";
import CompareScreen from "@/src/screens/CompareScreen";
import PlayerDetailScreen from "@/src/screens/PlayerDetailScreen";
import ShadowTeamScreen from "@/src/screens/ShadowTeamScreen";

const mockNavigation = { setOptions: () => {}, canGoBack: () => true, goBack: jest.fn() };
jest.mock("expo-router", () => ({
  Link: ({ children }) => children,
  Stack: { Screen: () => null },
  router: { canGoBack: () => false, push: () => {} },
  useFocusEffect: (effect) => require("react").useEffect(effect, [effect]),
  useLocalSearchParams: () => ({ id: "a" }),
  useNavigation: () => mockNavigation,
  useSegments: () => ["(tabs)", "search"],
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("expo-linear-gradient", () => ({ LinearGradient: ({ children }) => children }));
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

const player = (id, name) => ({ _id: id, name, fullName: name, position: "Defender", country: "Spain", elo: 70, age: 20 });
const players = [player("a", "Anna"), player("b", "Ben"), player("c", "Cara")];
let answers;
let sent;
let host;
let root;

const wait = (ms = 20) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)));
const text = () => host.textContent;
const click = async (node) => {
  await act(async () => node.click());
  await wait();
};
/** Waits for an element instead of a fixed time, which slow CI machines exceed. */
const until = async (find) => {
  for (let tries = 0; !find() && tries < 150; tries += 1) await wait();
  return find();
};
/** The innermost element with exactly this text; its click reaches the button around it. */
const byText = (label) => [...host.querySelectorAll("*")].filter((node) => node.textContent === label).pop();
const press = (label) => click(byText(label));
const type = (placeholder, value) =>
  act(async () => {
    const input = host.querySelector(`input[placeholder^="${placeholder}"], textarea[placeholder^="${placeholder}"]`);
    const { prototype } = input.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const open = async (Screen) => {
  await act(async () =>
    root.render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <AuthProvider>
          <QueryProvider><PaperProvider settings={{ icon: () => null }}><Screen /></PaperProvider></QueryProvider>
        </AuthProvider>
      </SafeAreaInsetsContext.Provider>,
    ),
  );
  await wait();
};

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  sent = [];
  answers = {
    "GET /players": () => players,
    "GET /search/status": () => ({ notice: null }),
  };
  global.fetch = jest.fn(async (url, { method = "GET", body } = {}) => {
    const [path, query] = url.replace(/^https?:\/\/[^/]+/, "").split("?");
    const input = body && JSON.parse(body);
    if (method !== "GET") sent.push([`${method} ${path}`, input]);
    const answer = answers[`${method} ${path}`];
    const value = answer ? answer(input, new URLSearchParams(query)) : { error: "Not found" };
    return { ok: Boolean(answer), status: answer ? 200 : 404, text: async () => JSON.stringify(value) };
  });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  jest.restoreAllMocks();
});

test("a scouting report draft survives switching tabs and is saved", async () => {
  let reports = [];
  answers["GET /players/a"] = () => players[0];
  answers["GET /players/a/similar"] = () => ({ items: [] });
  answers["GET /players/a/history"] = () => ({ history: [], alerts: [] });
  answers["GET /players/a/reports"] = () => ({
    reports,
    summary: { totalReports: reports.length, decisions: {} },
  });
  answers["POST /players/a/reports"] = (input) => {
    reports = [{ ...input, _id: "r1", userId: "user-1" }];
    return reports[0];
  };
  await open(PlayerDetailScreen);
  await press("Scouting");
  await type("Strengths", "pace, passing");
  await type("Notes", "Strong left foot");
  await press("History");
  expect(text()).toContain("No history available.");
  await press("Scouting");
  await press("Save report");
  expect(sent).toEqual([
    ["POST /players/a/reports", {
      rating: 7, decision: "watch", strengths: ["pace", "passing"], weaknesses: [], notes: "Strong left foot",
    }],
  ]);
  expect(text()).toContain("Rating 7/10");
  expect(text()).toContain("Delete my report");
});

test("the player list loads further pages", async () => {
  answers["GET /players/advanced"] = (_input, query) => ({
    items: query.get("offset") === "10" ? [players[1]] : [players[0]],
    total: 11,
  });
  await open(PlayerList);
  expect(text()).toContain("11 players");
  expect(text()).toContain("Anna");
  await press("Next");
  expect(text()).toContain("Ben");
  expect(text()).not.toContain("Anna");
});

test("two players face each other, more are ranked", async () => {
  answers["POST /players/compare"] = ({ ids }) => ({
    players: players.filter((item) => ids.includes(item._id)),
    ranking: ids.map((playerId) => ({ playerId, score: 9 })),
    metrics: { highestElo: ["b"], highestMarketValue: [], youngest: [], recentlyUpdated: [] },
  });
  await open(CompareScreen);
  await click(host.querySelector('[aria-label="Anna"]'));
  await click(host.querySelector('[aria-label="Ben"]'));
  await press("Compare selected");
  expect(sent).toEqual([["POST /players/compare", { ids: ["a", "b"] }]]);
  expect(host.querySelector('[aria-label="ELO: 70 and 70"]')).toBeTruthy();
  expect(text()).not.toContain("Ranking");

  await press("Change players");
  await click(host.querySelector('[aria-label="Cara"]'));
  await press("Compare selected");
  expect(sent.at(-1)[1]).toEqual({ ids: ["a", "b", "c"] });
  expect(text()).toContain("Ranking");
});

test("a player can be saved to a watchlist from the profile", async () => {
  const lists = [{ _id: "w1", name: "Summer", playerIds: [] }];
  answers["GET /players/a"] = () => players[0];
  answers["GET /watchlists"] = () => lists;
  answers["POST /watchlists/w1/players"] = ({ playerId }) => {
    lists[0] = { ...lists[0], playerIds: [playerId] };
    return lists[0];
  };
  await open(PlayerDetailScreen);
  await click(await until(() => host.querySelector('[aria-label="Watchlist"]:not([aria-disabled="true"])')));
  await click(await until(() => [...document.querySelectorAll("*")].filter((node) => node.textContent === "Summer").pop()));
  await until(() => sent.length);
  expect(sent).toEqual([["POST /watchlists/w1/players", { playerId: "a" }]]);
});

test("a found player can be added to the list", async () => {
  answers["POST /search"] = () => [{ name: "Dora", fullName: "Dora", country: "Italy" }];
  answers["POST /players"] = () => player("d", "Dora");
  await open(SearchScreen);
  await type("Search by", "ann");
  expect(text()).toContain("Saved players · 1");
  await type("Search by", "dora");
  expect(text()).toContain("None of your saved players has this name.");
  await press("Search online");
  expect(text()).toContain("Online results · 1");
  await press("Add");
  expect(Alert.alert).toHaveBeenLastCalledWith("Success", "Dora was added to your list.");
  expect(byText("Add")).toBeUndefined();
});

test("the squad builder changes the primary player and moves on after deleting a squad", async () => {
  const slot = { id: "gk", label: "Goalkeeper", shortLabel: "GK", positionGroup: "Goalkeeper", x: 50, y: 90 };
  const team = (id, name) => ({
    _id: id, name, formation: "4-3-3", slots: [slot], players,
    assignments: [{ slotId: "gk", playerIds: ["a", "b"] }],
  });
  let teams = [team("t1", "First squad"), team("t2", "Second squad")];
  answers["GET /shadow-teams"] = () => teams;
  answers["GET /shadow-teams/t1"] = () => teams.find((item) => item._id === "t1");
  answers["GET /shadow-teams/t2"] = () => teams.find((item) => item._id === "t2");
  answers["PUT /shadow-teams/t1"] = (input) => Object.assign(teams[0], input);
  answers["DELETE /shadow-teams/t1"] = () => {
    teams = teams.slice(1);
    return {};
  };
  await open(ShadowTeamScreen);
  await press("Start");
  expect(sent[0][1].assignments).toEqual([{ slotId: "gk", playerIds: ["b", "a"] }]);
  expect(text()).toContain("★ Ben");

  // The trash icon is the only control in the row with the name.
  const name = [...host.querySelectorAll("*")].filter((node) => node.textContent === "First squad").pop();
  await click(name.parentElement.parentElement.lastElementChild);
  await act(async () => Alert.alert.mock.lastCall[2].find((item) => item.text === "Delete").onPress());
  await wait();
  expect(text()).toContain("Second squad");
  expect(text()).not.toContain("First squad");
});

test("tapping an open position picks one player for it", async () => {
  const slot = { id: "lb", label: "Left Back", shortLabel: "LB", positionGroup: "Defender", x: 14, y: 70 };
  const forward = { ...player("f", "Finn"), position: "Forward" };
  const squad = { _id: "t1", name: "First squad", formation: "4-3-3", slots: [slot], players: [], assignments: [] };
  jest.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390, height: 590 });
  answers["GET /players"] = () => [...players, forward];
  answers["GET /shadow-teams"] = () => [squad];
  answers["GET /shadow-teams/t1"] = () => squad;
  answers["PUT /shadow-teams/t1"] = (input) => Object.assign(squad, input, { players });
  const row = (name) => document.querySelector(`[role="checkbox"][aria-label^="${name}"]`);
  await open(ShadowTeamScreen);
  await press("Add player");
  await click(await until(() => row("Anna")));
  expect(row("Finn")).toBeNull();
  await click(row("Ben"));
  await click([...document.querySelectorAll("*")].filter((node) => node.textContent === "Add player").pop());
  await until(() => sent.length);
  expect(sent).toEqual([
    ["PUT /shadow-teams/t1", { name: "First squad", formation: "4-3-3", assignments: [{ slotId: "lb", playerIds: ["b"] }] }],
  ]);
});

test("a failed load can be repeated", async () => {
  const load = answers["GET /players"];
  delete answers["GET /players"];
  await open(CompareScreen);
  expect(text()).toContain("Players could not be loaded.");
  answers["GET /players"] = load;
  await press("Retry");
  expect(host.querySelector('[aria-label="Anna"]')).toBeTruthy();
});
