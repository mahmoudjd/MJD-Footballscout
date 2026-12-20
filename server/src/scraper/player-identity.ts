import {normalizeDate} from "./utils";

export function searchText(value: string) {
    return value
        .normalize("NFKD")
        .toLowerCase()
        .replace(/\p{M}/gu, "")
        .replace(/ø/g, "o")
        .replace(/ł/g, "l")
        .replace(/ß/g, "ss")
        .replace(/đ/g, "d")
        .replace(/ı/g, "i")
        .replace(/[^\p{L}\p{N}]+/gu, "");
}

type Identity = {
    name?: string;
    title?: string;
    fullName?: string;
    born?: string;
    country?: string;
    currentClub?: string;
    transfermarktId?: string;
    sportsDbId?: string;
};

export function playerNames(player: Identity) {
    const names = [player.name, player.fullName, player.title].flatMap((value) => {
        if (!value || typeof value !== "string") return [];
        try {
            value = decodeURIComponent(value);
        } catch {
            /* retain literal percent signs */
        }
        const name = value.trim().replace(/^\d+[. ]+\s*/, "");
        return searchText(name).length >= 2 ? [name] : [];
    });
    return [...new Set(names)];
}

function shortName(a: string, b: string) {
    const parts = a.split(/[\s.]+/).filter(Boolean);
    const other = b.split(/[\s.]+/).filter(Boolean);
    if (
        parts.length >= 2 &&
        other.length > parts.length &&
        parts.every((p) => other.some((q) => searchText(p) === searchText(q)))
    )
        return true;
    if (parts.length === 1) return searchText(a) === searchText(other[other.length - 1] || "");
    return (
        other.length > 1 &&
        searchText(parts[parts.length - 1]!) === searchText(other[other.length - 1]!) &&
        (searchText(parts[0]) === searchText(other[0]) ||
            (searchText(parts[0]).length === 1 && searchText(other[0]).startsWith(searchText(parts[0]))))
    );
}

// Birth date resolves initials and namesakes. Without it, require a unique
// full name or a corroborated single name, and reject conflicting countries.
export function matchScore(saved: Identity, candidate: Identity) {
    if (saved.transfermarktId && candidate.transfermarktId)
        return saved.transfermarktId === candidate.transfermarktId ? 5 : 0;
    if (saved.sportsDbId && candidate.sportsDbId) return saved.sportsDbId === candidate.sportsDbId ? 5 : 0;
    const birthday = normalizeDate(saved.born || "");
    const born = normalizeDate(candidate.born || "");
    if (birthday && born && birthday !== born) return 0;
    const names = playerNames(saved),
        aliases = playerNames(candidate);
    const exact = names.filter((a) => aliases.some((b) => searchText(a) === searchText(b)));
    if (birthday && born) {
        if (exact.length) return 4;
        return names.some((a) => aliases.some((b) => shortName(a, b) || shortName(b, a))) ? 3 : 0;
    }
    if (!exact.length) return 0;
    const country = searchText(saved.country || "");
    const other = searchText(candidate.country || "");
    if (country && other && country !== other) return 0;
    if (exact.some((name) => name.split(/\s+/).filter((part) => searchText(part).length >= 2).length >= 2)) return 2;
    if (country && country === other && exact.some((name) => !/[.\s]/.test(name) && searchText(name).length >= 4))
        return 1;
    const club = searchText(saved.currentClub || "");
    return club && club === searchText(candidate.currentClub || "") ? 1 : 0;
}

// undefined means there was no match. A tie (null) must stop the refresh
// before another source with fewer namesakes can silently pick a winner.
export function uniqueMatch<T extends Identity>(saved: Identity, candidates: T[]) {
    let best: T | null | undefined;
    let score = 0;
    for (const candidate of candidates) {
        const current = matchScore(saved, candidate);
        if (current > score) {
            score = current;
            best = candidate;
        } else if (current > 0 && current === score) best = null;
    }
    return best;
}
