/**
 * Personal data carries the user id, so nobody sees data of the previous account.
 * The short keys match everything below them.
 */
export const queryKeys = {
  profile: (userId?: string) => ["profile", userId],
  watchlists: ["watchlists"],
  watchlistList: (userId?: string) => ["watchlists", "list", userId],
  watchlist: (userId: string | undefined, watchlistId: string) => [
    "watchlists",
    "detail",
    userId,
    watchlistId,
  ],
  candidates: ["candidates"],
  candidateList: (userId?: string) => ["candidates", userId],
  squads: ["squads"],
  squadList: (userId?: string) => ["squads", "list", userId],
  squad: (userId: string | undefined, squadId: string) => ["squads", "detail", userId, squadId],
  players: ["players"],
  /** All lists of players, but not the single profiles. */
  playerLists: ["players", "lists"],
  allPlayers: ["players", "lists", "all"],
  playerPage: (filters: object) => ["players", "lists", "page", filters],
  player: (playerId: string) => ["players", "profile", playerId],
  similarPlayers: (playerId: string) => ["players", "similar", playerId],
  scouting: (userId: string | undefined, playerId: string) => [
    "players",
    "scouting",
    userId,
    playerId,
  ],
  searchNotice: ["searchNotice"],
};
