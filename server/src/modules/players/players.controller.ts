import {profileDetails, resolveSavedPlayers, saveCataloguePlayer} from "./catalogue-search";
import {playerChanges} from "./player-refresh";
import {PLAYER_LIST_PROJECTION, PlayerTypeSchemaWithoutID, type PlayerType} from "./player.model";
import {AppContext} from "../../context/types";
import {ObjectId} from "mongodb";
import {extractPlayerData, scrapersEnabled} from "../../scraper/scrapingData";
import {isApiFootballConfigured} from "../../scraper/extractApiFootball";
import {playerNames, searchText, uniqueMatch, matchScore} from "../../scraper/player-identity";
import {searchSportsDb} from "../../scraper/sports-db";
import logger from "../../logger/logger";
import {ApiError} from "../../middleware/customErrors";
import {getCatalogue, type Catalogue} from "../../scraper/transfermarkt";
import {playerWebsite} from "../../scraper/player-website";
import {normalizePosition} from "../../scraper/position";

function normalizePositionForStats(position: string | undefined) {
    return normalizePosition(position) || "Unknown";
}

function incrementCounter(map: Map<string, number>, key: string) {
    map.set(key, (map.get(key) || 0) + 1);
}

export function parseCompactCurrency(value: unknown, unitHint?: unknown) {
    return parseCompactCurrencyWithUnit(value, unitHint);
}

function detectUnitMultiplier(input: unknown) {
    if (input === null || input === undefined) return 1;

    const unitTokens = String(input)
        .toLowerCase()
        .replace(/[0-9.,'’`+\-_/]/g, " ")
        .replace(/[€$£¥]/g, " ")
        .split(/\s+/)
        .filter(Boolean);

    if (unitTokens.some((token) =>
        token === "mrd" ||
        token === "bn" ||
        token === "b" ||
        token.startsWith("billion") ||
        token.startsWith("milliard"),
    )) {
        return 1_000_000_000;
    }

    if (unitTokens.some((token) =>
        token === "m" ||
        token === "mio" ||
        token.startsWith("million"),
    )) {
        return 1_000_000;
    }

    if (unitTokens.some((token) =>
        token === "k" ||
        token === "tsd" ||
        token === "th" ||
        token.startsWith("thousand") ||
        token.startsWith("tausend"),
    )) {
        return 1_000;
    }

    return 1;
}

function extractNumberPart(input: string) {
    const matched = input.match(/[-+]?\d[\d.,'’`\s]*/);
    return matched ? matched[0] : "";
}

function normalizeNumberString(input: string) {
    let normalized = input
        .trim()
        .replace(/\s+/g, "")
        .replace(/['’`]/g, "");

    if (!normalized) return "";

    const hasComma = normalized.includes(",");
    const hasDot = normalized.includes(".");

    if (hasComma && hasDot) {
        const decimalSeparator = normalized.lastIndexOf(",") > normalized.lastIndexOf(".") ? "," : ".";
        const thousandSeparatorRegex = decimalSeparator === "," ? /\./g : /,/g;
        normalized = normalized.replace(thousandSeparatorRegex, "");
        if (decimalSeparator === ",") normalized = normalized.replace(",", ".");
        return normalized;
    }

    if (hasComma) {
        const parts = normalized.split(",");
        if (parts.length > 2) return parts.join("");
        const [left, right] = parts;
        if (!right) return left;
        if (right.length === 3 && left.length <= 3) return left + right;
        return `${left}.${right}`;
    }

    if (hasDot) {
        const parts = normalized.split(".");
        if (parts.length > 2) return parts.join("");
        const [left, right] = parts;
        if (!right) return left;
        if (right.length === 3 && left.length <= 3) return left + right;
        return `${left}.${right}`;
    }

    return normalized;
}

function parseCompactCurrencyWithUnit(value: unknown, unitHint: unknown) {
    if (value === null || value === undefined) return 0;

    const valueUnitMultiplier = detectUnitMultiplier(value);
    const hintUnitMultiplier = detectUnitMultiplier(unitHint);
    const multiplier = valueUnitMultiplier !== 1 ? valueUnitMultiplier : hintUnitMultiplier;

    const amount = typeof value === "number"
        ? value
        : Number(normalizeNumberString(extractNumberPart(String(value)) || String(value)));

    if (!Number.isFinite(amount)) return 0;
    const total = Math.round(amount * multiplier);
    return Math.max(0, total);
}

function normalizeOptionalString(value: unknown): string | null {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    }
    const asString = String(value).trim();
    return asString.length > 0 ? asString : null;
}

async function persistPlayerHistoryIfChanged(context: AppContext, oldPlayer: any, newPlayer: any) {
    const oldElo = typeof oldPlayer?.elo === "number" ? oldPlayer.elo : null;
    const newElo = typeof newPlayer?.elo === "number" ? newPlayer.elo : null;
    const eloDelta = oldElo !== null && newElo !== null ? newElo - oldElo : null;
    const eloChanged = eloDelta !== null && eloDelta !== 0;

    const oldValue = normalizeOptionalString(oldPlayer?.value);
    const newValue = normalizeOptionalString(newPlayer?.value);
    const valueChanged = oldValue !== newValue;

    const oldClub = normalizeOptionalString(oldPlayer?.currentClub);
    const newClub = normalizeOptionalString(newPlayer?.currentClub);
    const clubChanged = oldClub !== newClub;

    if (!eloChanged && !valueChanged && !clubChanged) {
        return;
    }

    await context.playerHistories.insertOne({
        playerId: String(oldPlayer?._id || newPlayer?._id || ""),
        timestamp: new Date(),
        oldElo,
        newElo,
        eloDelta,
        oldValue,
        newValue,
        valueChanged,
        oldClub,
        newClub,
        clubChanged,
    } as any);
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

export async function getPlayerById(context: AppContext, id: string) {
    try {
        logger.debug(`Fetching player by ID: ${id}`);
        if (!ObjectId.isValid(id)) {
            throw new ApiError(400, "Invalid player id");
        }
        const playerId = new ObjectId(id);
        const player = await context.players.findOne({_id: playerId});
        if (!player) {
            logger.warn(`Player not found with ID: ${id}`);
            return null;
        }
        return {...player, website: playerWebsite(player.website), ...profileDetails(player, await getCatalogue()), position: normalizePosition(player.position)};
    } catch (error: any) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error(`Failed to fetch player by ID ${id}: ${error.stack || error.message}`);
        throw new Error("Failed to fetch player by ID");
    }
}

export async function createPlayer(context: AppContext, player: any) {
    if (player?.transfermarktId !== undefined) return saveCataloguePlayer(context, player.transfermarktId);
    try {
        logger.debug(`Creating player with name: ${player?.name}`);
        player.timestamp = new Date();

        const safeData = PlayerTypeSchemaWithoutID.safeParse({...player, performance: undefined, playerElo: undefined});
        if (!safeData.success) {
            throw new Error(`Failed to parse player data: ${JSON.stringify(safeData.error.issues, null, 2)}`);
        }

        // Query with the validated data: raw input could carry operators like {$ne: null}.
        const existing = await context.players.findOne({
            fullName: safeData.data.fullName,
            born: safeData.data.born,
            country: safeData.data.country,
        });

        if (existing) {
            logger.warn(`Player already exists: ${player.fullName}, born ${player.born}`);
            return existing;
        }

        // @ts-ignore
        const result = await context.players.insertOne(safeData.data);
        const inserted = await context.players.findOne({_id: result.insertedId});

        logger.info(`Inserted player: ${inserted?.name}`);
        return inserted;

    } catch (error: any) {
        logger.error(`Failed to insert player: ${error.message}`);
        throw new Error("Failed to insert player: " + error.message);
    }
}

export async function deletePlayerById(context: AppContext, id: string) {
    try {
        logger.info(`Deleting player by ID: ${id}`);
        if (!ObjectId.isValid(id)) {
            throw new ApiError(400, "Invalid player id");
        }
        const playerId = new ObjectId(id);
        const player = await context.players.findOne({_id: playerId});
        if (!player) {
            logger.warn(`Player not found with ID: ${id}`);
            return null;
        }
        const deletedPlayer = await context.players.deleteOne({_id: playerId});
        if (!deletedPlayer.acknowledged) {
            logger.warn(`Failed to delete player with ID (${id})`);
            return null;
        }
        return deletedPlayer;
    } catch (error: any) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error(`Failed to delete player by ID ${id}: ${error.stack || error.message}`);
        throw new Error("Failed to delete player by ID");
    }
}

// Profiles with a provider ID must never fall back to another player by name.
async function refreshFields(saved: PlayerType, catalogue: Catalogue | undefined) {
    const details = profileDetails(saved, catalogue, true);
    if (details !== undefined || saved.transfermarktId) return details;
    const names = playerNames(saved).sort((a, b) => b.length - a.length);
    for (const term of names.slice(0, 2)) {
        const online = await searchSportsDb(term).catch(() => []);
        const match = uniqueMatch(saved, online);
        if (match)
            return {
                ...playerChanges(saved, match),
                ...(!saved.sportsDbId && match.sportsDbId ? {sportsDbId: match.sportsDbId} : {}),
            };
        if (saved.sportsDbId || match === null) return;
        const alternative = uniqueMatch(saved, await extractPlayerData(term));
        if (alternative) return playerChanges(saved, alternative);
        if (alternative === null) return;
    }
}

type UpdateStatus = "updated" | "unchanged" | "unavailable";
type UpdateResult = PlayerType & {updateStatus: UpdateStatus};

async function refreshPlayer(context: AppContext, id: ObjectId, catalogue: Catalogue | undefined): Promise<UpdateResult | null> {
    const saved = await context.players.findOne({_id:id});
    if (!saved) return null;
    const fields = await refreshFields(saved,catalogue);
    if (!fields || !Object.keys(fields).length) {
        return {...saved, website: playerWebsite(saved.website), updateStatus: fields ? "unchanged" : "unavailable"};
    }

    // A concurrent refresh might have committed while we waited for the source.
    // Avoid overwriting that result or inserting the same history entry twice.
    const updated = await context.players.findOneAndUpdate(
        {_id:id, timestamp:saved.timestamp ?? null}, // null matches a missing or null field
        {$set:{...fields, timestamp:new Date()}},
        {returnDocument:"after"},
    );
    if (!updated) {
        const latest = await context.players.findOne({_id:id});
        if (!latest) return null;
        throw new ApiError(409,"Player changed during refresh. Please retry.");
    }
    await persistPlayerHistoryIfChanged(context,saved,updated);
    return {...updated,updateStatus:"updated"};
}

export async function updatePlayerFromWebSites(context: AppContext, playerId: string) {
    if (!ObjectId.isValid(playerId)) throw new ApiError(400,"Invalid player id");
    return refreshPlayer(context, new ObjectId(playerId), await getCatalogue());
}

// Submitted searches combine saved profiles and catalogue results. Web calls
// are deliberately kept out of the type-ahead endpoint.
export async function searchPlayers(context: AppContext, name: string) {
    const term = name.trim();
    const key = searchText(term);
    if (key.length < 2) return [];
    const exact = (player: Partial<PlayerType>) => playerNames(player).some((alias) => searchText(alias) === key);
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(escaped, "i");
    const [local, catalogue] = await Promise.all([
        context.players.find({$or: [{name: pattern}, {fullName: pattern}, {title: pattern}]}, {limit: 25}).toArray(),
        getCatalogue(),
    ]);
    const hits = catalogue?.search(term) ?? [];
    const results: Array<Omit<PlayerType, "_id"> & {_id?: ObjectId}> = await resolveSavedPlayers(context, hits, catalogue);
    for (const row of local) {
        if (!playerNames(row).some((alias) => searchText(alias).includes(key))) continue;
        if (!results.some((p) => p._id && String(p._id) === String(row._id))) results.push(row);
    }
    // A direct catalogue match needs no web quota. Partial or suggested spellings
    // can still be improved by an exact result from another source.
    const direct = hits.some((p) => exact(p) || searchText(p.name.split(/\s+/).pop() || "") === key);
    if (!direct && !results.some(exact)) {
        const [sports, alternative] = await Promise.allSettled([
            searchSportsDb(term),
            isApiFootballConfigured() || scrapersEnabled() ? extractPlayerData(term) : Promise.resolve([]),
        ]);
        if (sports.status === "rejected") logger.warn("TheSportsDB unavailable during player search");
        const online = [
            ...(alternative.status === "fulfilled" ? alternative.value : []),
            ...(sports.status === "fulfilled" ? sports.value : []),
        ];
        for (const player of await resolveSavedPlayers(context, online)) {
            if (results.some((p) => matchScore(p, player) > 0)) continue;
            results.push(player);
        }
        // An empty search in a healthy catalogue is a valid result, even if a web provider failed.
        if (!catalogue && !results.length && sports.status === "rejected") {
            throw new ApiError(503, "Online player search unavailable");
        }
    }
    return results.sort((a, b) => Number(exact(b)) - Number(exact(a)));
}

export async function getPlayers(context: AppContext) {
    try {
        logger.debug("Fetching all players");
        // List views never render these per-player arrays; profiles load /players/:id.
        const players = await context.players
            .find({}, {projection: PLAYER_LIST_PROJECTION})
            .toArray();
        if (players.length === 0) {
            logger.warn("No players found");
            return [];
        }
        const catalogue = players.some(p => p.transfermarktId) ? await getCatalogue() : undefined;
        return players.map((player) => ({
            ...player,
            website: playerWebsite(player.website) || (player.transfermarktId && catalogue?.website(player.transfermarktId)) || "",
            position: normalizePosition(player.position),
        }));
    } catch (error: any) {
        logger.error(`Error fetching players: ${error.stack || error.message}`);
        throw new Error("Failed to fetch players");
    }
}

export async function getPlayersStats(context: AppContext) {
    try {
        logger.debug("Calculating players stats");
        const players = await context.players.find({}, {
            projection: {
                age: 1,
                elo: 1,
                position: 1,
                country: 1,
                timestamp: 1,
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
            if (Number.isFinite(player.age) && player.age > 0) {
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
    } catch (error: any) {
        logger.error(`Error calculating players stats: ${error.stack || error.message}`);
        throw new Error("Failed to calculate players stats");
    }
}

export async function getPlayersHighlights(context: AppContext) {
    try {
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
    } catch (error: any) {
        logger.error(`Error calculating players highlights: ${error.stack || error.message}`);
        throw new Error("Failed to calculate players highlights");
    }
}

export async function updateAllPlayers(context: AppContext) {
    const ids = await context.players.find({}, {projection:{_id:1}}).toArray();
    const catalogue = await getCatalogue();
    const configured = Number(process.env.UPDATE_ALL_PLAYERS_CONCURRENCY || 5);
    const concurrency = Number.isFinite(configured) && configured >= 1 ? Math.min(Math.floor(configured),20) : 5;
    const counts = {updated:0, unchanged:0, unavailable:0, failed:0};
    const players: PlayerType[] = [];

    for (let index = 0; index < ids.length; index += concurrency) {
        const batch = ids.slice(index,index+concurrency);
        const results = await Promise.all(batch.map(async ({_id})=>{
            try {
                const result = await refreshPlayer(context,_id,catalogue);
                if (!result) {
                    counts.unavailable++;
                    return;
                }
                const {updateStatus,...player} = result;
                counts[updateStatus]++;
                if (updateStatus === "updated") return player;
            } catch (error) {
                counts.failed++;
                logger.error("Error updating player " + _id, error);
            }
        }));
        for (const player of results) if (player) players.push(player);
    }

    const message = [counts.updated + " updated", counts.unchanged + " unchanged",
        counts.unavailable + " unavailable", counts.failed + " failed"].join(" · ");
    return {message,counts,players};
}

export async function initializePlayers(context: AppContext) {
    try {
        const playerCount = await context.players.countDocuments();

        if (playerCount === 0) {
            logger.info("Initializing famous players...");

            const playersToInitialize = [
                "Cristiano Ronaldo",
                "Lionel Messi",
                "Neymar",
                "Ronaldinho",
                "David Beckham",
            ];

            for (const playerName of playersToInitialize) {
                const players = await extractPlayerData(playerName);

                for (const player of players) {
                    const safeData = PlayerTypeSchemaWithoutID.safeParse(player);
                    if (!safeData.success) {
                        throw new Error(`Failed to parse player data: ${safeData.error.message}`);
                    }
                    // @ts-ignore
                    await context.players.insertOne(safeData.data);
                    logger.info(`Inserted famous player: ${player.fullName}`);
                }
            }

            logger.info("Famous players initialized successfully.");
        } else {
            logger.info("Players already initialized.");
        }
    } catch (error: any) {
        logger.error(`Error initializing players: ${error.stack || error.message}`);
        throw new Error("Failed to initialize players");
    }
}
