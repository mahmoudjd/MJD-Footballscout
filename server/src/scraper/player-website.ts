import {isIP} from "node:net";
import {z} from "zod";

// A database profile or a social media account is not a player's own website.
const profileHosts =
    /(^|\.)(transfermarkt|besoccer|playmakerstats|soccerway|fussballdaten|worldfootball|fbref|sofascore|fotmob|zerozero|wikipedia|wikidata|facebook|instagram|twitter|x|youtube|tiktok|linkedin|threads|linktr|t\.co|bit\.ly)(\.|$)/i;
const profilePaths = /\/(players?|jugadores?|spieler|joueurs?|profiles?|profil|teams?|squads?|selectie)(\/|$)/i;

export function playerWebsite(value: string | undefined) {
    if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return "";
    try {
        const url = new URL(value.trim());
        const host = url.hostname.replace(/\.$/, "");
        if (
            !host.includes(".") ||
            isIP(host) ||
            url.username ||
            url.password ||
            url.port ||
            /\.(localhost|local|internal)$/i.test(host) ||
            profileHosts.test(host) ||
            profilePaths.test(url.pathname)
        )
            return "";
        return url.href;
    } catch {
        return "";
    }
}

const field = z.object({value: z.string().min(1)});
const websites = z.object({
    results: z.object({
        bindings: z
            .array(
                z.object({
                    id: z.object({value: z.string()}),
                    player: field,
                    website: field,
                }),
            )
            .min(1),
    }),
});

export function parseWebsites(data: unknown) {
    const index = new Map<string, {entity: string; urls: Set<string>}>();
    for (const {id, player, website} of websites.parse(data).results.bindings) {
        if (!/^\d+$/.test(id.value)) continue;
        const entry = index.get(id.value) ?? {entity: player.value, urls: new Set<string>()};
        if (entry.entity !== player.value) entry.entity = "";
        const url = playerWebsite(website.value);
        if (url) entry.urls.add(url);
        index.set(id.value, entry);
    }
    return index;
}

function normalize(text: string) {
    return text
        .normalize("NFKD")
        .toLowerCase()
        .replace(/\p{M}/gu, "")
        .replace(/ß/g, "ss")
        .replace(/[^a-z0-9]/g, "");
}

// Wikidata can include club pages, stale statements or conflicting domains.
export function officialWebsite(index: ReturnType<typeof parseWebsites>, id: string, name: string) {
    const entry = index.get(id);
    if (!entry?.entity) return "";
    const transliterated = name.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
    const names = [name, transliterated]
        .flatMap((value) => value.split(/\s+/))
        .map(normalize)
        .filter((part) => part.length >= 4);
    const fullName = normalize(name);
    const candidates = [...entry.urls]
        .map((value) => new URL(value))
        .filter((url) => {
            const domain = normalize(url.hostname.split(".").slice(0, -1).join(""));
            return names.some((part) => domain.includes(part)) || (fullName.length >= 3 && domain.includes(fullName));
        });
    const domains = new Set(candidates.map((url) => url.hostname.replace(/^www\./, "")));
    if (domains.size !== 1) return "";
    candidates.sort(
        (a, b) => Number(b.protocol === "https:") - Number(a.protocol === "https:") || a.href.length - b.href.length,
    );
    return candidates[0].href;
}
