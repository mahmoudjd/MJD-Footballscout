import {AppContext} from "../../context/types";
import logger from "../../logger/logger";
import {normalizePosition} from "../../scraper/position";
import {parseCompactCurrency} from "./compact-currency";

function normalizePositionForStats(position: string | undefined) {
    return normalizePosition(position) || "Unknown";
}

function incrementCounter(map: Map<string, number>, key: string) {
    map.set(key, (map.get(key) || 0) + 1);
}

function toHighlightPlayer(player: any) {
    return {
        _id: String(player?._id || ""),
        name: player?.name || "",
        age: typeof player?.age === "number" ? player.age : 0,
        country: player?.country || "Unknown",
        position: normalizePositionForStats(player?.position),
        elo: typeof player?.elo === "number" ? player.elo : 0,
        image: player?.image || "",
        currentClub: player?.currentClub || "",
        value: player?.value === null || player?.value === undefined ? "" : String(player.value),
        currency: player?.currency === null || player?.currency === undefined ? "" : String(player.currency),
    };
}

export async function getPlayersStats(context: AppContext) {
    logger.debug("Calculating players stats");
    const players = await context.players.find({}, {
        projection: {
            age: 1,
            elo: 1,
            position: 1,
            country: 1,
            timestamp: 1,
            legend: 1,
        },
    }).toArray();

    if (players.length === 0) {
        return {
            totalPlayers: 0,
            averageAge: 0,
            averageElo: 0,
            positions: [],
            topCountries: [],
            latestUpdate: null,
        };
    }

    let ageSum = 0;
    let ageCount = 0;
    let eloSum = 0;
    let eloCount = 0;
    let latestUpdateMs: number | null = null;

    const positionCount = new Map<string, number>();
    const countryCount = new Map<string, number>();

    for (const player of players) {
        if (!player.legend && Number.isFinite(player.age) && player.age > 0) {
            ageSum += player.age;
            ageCount += 1;
        }

        if (Number.isFinite(player.elo) && player.elo > 0) {
            eloSum += player.elo;
            eloCount += 1;
        }

        incrementCounter(positionCount, normalizePositionForStats(player.position));
        incrementCounter(countryCount, player.country || "Unknown");

        const parsedTimestamp = player.timestamp ? new Date(player.timestamp).getTime() : Number.NaN;
        if (!Number.isNaN(parsedTimestamp) && (latestUpdateMs === null || parsedTimestamp > latestUpdateMs)) {
            latestUpdateMs = parsedTimestamp;
        }
    }

    const positions = Array.from(positionCount.entries())
        .map(([position, count]) => ({position, count}))
        .sort((a, b) => b.count - a.count);

    const topCountries = Array.from(countryCount.entries())
        .map(([country, count]) => ({country, count}))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    return {
        totalPlayers: players.length,
        averageAge: ageCount > 0 ? Number((ageSum / ageCount).toFixed(1)) : 0,
        averageElo: eloCount > 0 ? Math.round(eloSum / eloCount) : 0,
        positions,
        topCountries,
        latestUpdate: latestUpdateMs ? new Date(latestUpdateMs).toISOString() : null,
    };
}

export async function getPlayersHighlights(context: AppContext) {
    logger.debug("Calculating players highlights");
    const players = await context.players.find({}, {
        projection: {
            name: 1,
            age: 1,
            country: 1,
            position: 1,
            elo: 1,
            image: 1,
            currentClub: 1,
            value: 1,
            currency: 1,
        },
    }).toArray();

    if (players.length === 0) {
        return {
            topEloPlayers: [],
            youngTalents: [],
            marketLeaders: [],
        };
    }

    const byEloDesc = [...players].sort((a, b) => (b.elo || 0) - (a.elo || 0));
    const byMarketValueDesc = [...players].sort(
        (a, b) => parseCompactCurrency(b.value, b.currency) - parseCompactCurrency(a.value, a.currency),
    );

    const topEloPlayers = byEloDesc.slice(0, 5).map(toHighlightPlayer);
    const youngTalents = byEloDesc
        .filter((p) => p.age > 0 && p.age <= 23)
        .slice(0, 5)
        .map(toHighlightPlayer);
    const marketLeaders = byMarketValueDesc.slice(0, 5).map(toHighlightPlayer);

    return {
        topEloPlayers,
        youngTalents,
        marketLeaders,
    };
}
