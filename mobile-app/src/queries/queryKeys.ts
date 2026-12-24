/**
 * Personal data carries the user id, so nobody sees data of the previous account.
 * The short keys match everything below them.
 */
export const queryKeys = {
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
};
