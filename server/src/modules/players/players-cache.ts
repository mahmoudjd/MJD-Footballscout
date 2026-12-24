import type {AppContext} from "../../context/types";

// ponytail: one cache per server process. With several instances, another
// instance can serve an old list until the entry expires.
const TTL_MS = 5 * 60_000;
type Entry = {expires: number; data: Promise<unknown>};
const caches = new WeakMap<AppContext, Map<string, Entry>>();

/** Keeps a public player response in memory until a player changes or the time is up. */
export function cachePlayers<T>(context: AppContext, key: string, load: () => Promise<T>): Promise<T> {
    let cache = caches.get(context);
    if (!cache) caches.set(context, (cache = new Map()));
    const saved = cache.get(key);
    if (saved && saved.expires > Date.now()) return saved.data as Promise<T>;

    const entry: Entry = {expires: Date.now() + TTL_MS, data: load()};
    cache.set(key, entry);
    entry.data.catch(() => {
        if (cache.get(key) === entry) cache.delete(key);
    });
    return entry.data as Promise<T>;
}

/** Call after every write to the players collection. */
export function clearPlayersCache(context: AppContext) {
    caches.get(context)?.clear();
}
