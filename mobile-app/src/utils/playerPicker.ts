import type { RecruitmentPriority, SearchPlayerType } from "@/src/data/Types";

// Same rules as web-app/src/features/players/lib/player-picker.ts.
export const pickerPositions = ["Goalkeeper", "Defender", "Midfielder", "Forward"] as const;
export type PickerPosition = (typeof pickerPositions)[number];

export interface PlayerPick {
  player: SearchPlayerType;
  priority: RecruitmentPriority;
}

function normalize(value: string) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Players from the catalogue have no `_id` until they are saved. */
export function pickKey(player: SearchPlayerType) {
  return player._id ?? `catalogue:${player.transfermarktId}`;
}

/** Saved players that match, best ELO first, and catalogue players that are not saved yet. */
export function findPlayers({
  players,
  catalogue,
  search,
  position,
  onlyIds,
}: {
  players: SearchPlayerType[];
  catalogue: SearchPlayerType[];
  search: string;
  position: PickerPosition | null;
  onlyIds?: ReadonlySet<string>;
}) {
  const query = normalize(search);
  const hasPosition = (player: SearchPlayerType) =>
    !position || normalize(player.position ?? "").includes(position.toLowerCase());
  const matches = players.filter((player) =>
    normalize(
      [player.name, player.fullName, player.title, player.currentClub, player.country].join(" "),
    ).includes(query),
  );
  // The catalogue also finds saved players by spellings the list above does not know.
  const known = new Set(matches.map((player) => player._id));
  const saved = [...matches, ...catalogue.filter(({ _id }) => _id && !known.has(_id))]
    .filter((player) => hasPosition(player) && (!onlyIds || onlyIds.has(player._id!)))
    .sort((a, b) => (b.elo || 0) - (a.elo || 0));
  return {
    saved,
    unsaved: onlyIds ? [] : catalogue.filter((player) => !player._id && hasPosition(player)),
  };
}

/**
 * Adds one player after the other, so they keep the order they were picked in.
 * Returns the picks that failed, ready for another attempt.
 */
export async function addPicks(
  picks: PlayerPick[],
  save: (player: SearchPlayerType) => Promise<SearchPlayerType>,
  add: (playerId: string, priority: RecruitmentPriority) => unknown,
) {
  const failed: PlayerPick[] = [];
  for (const pick of picks) {
    let player = pick.player;
    try {
      if (!player._id) player = await save(player);
      await add(player._id!, pick.priority);
    } catch {
      failed.push({ ...pick, player });
    }
  }
  return failed;
}

/**
 * Saves new players and then adds all picks with a single request.
 * Returns the picks that failed, ready for another attempt.
 */
export async function addPicksAtOnce(
  picks: PlayerPick[],
  save: (player: SearchPlayerType) => Promise<SearchPlayerType>,
  addAll: (playerIds: string[]) => unknown,
) {
  const failed: PlayerPick[] = [];
  const ready = await Promise.all(
    picks.map(async (pick) => {
      if (pick.player._id) return pick;
      try {
        return { ...pick, player: await save(pick.player) };
      } catch {
        failed.push(pick);
      }
    }),
  ).then((results) => results.filter((pick) => pick !== undefined));
  if (!ready.length) return failed;
  try {
    await addAll(ready.map(({ player }) => player._id!));
    return failed;
  } catch {
    return [...ready, ...failed];
  }
}
