import {profileDetails, saveCataloguePlayer} from "./catalogue-search";
import {PLAYER_LIST_PROJECTION, PlayerTypeSchemaWithoutID} from "./player.model";
import {clearPlayersCache} from "./players-cache";
import {AppContext} from "../../context/types";
import {ObjectId} from "mongodb";
import logger from "../../logger/logger";
import {ApiError} from "../../middleware/customErrors";
import {getCatalogue} from "../../scraper/transfermarkt";
import {playerWebsite} from "../../scraper/player-website";
import {normalizePosition} from "../../scraper/position";

export async function getPlayers(context: AppContext) {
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
}

export async function getPlayerById(context: AppContext, id: string) {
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
}

export async function createPlayer(context: AppContext, player: any) {
    if (player?.transfermarktId !== undefined) return saveCataloguePlayer(context, player.transfermarktId);
    const data = PlayerTypeSchemaWithoutID.parse({
        ...player,
        timestamp: new Date(),
        performance: undefined,
        playerElo: undefined,
    });

    // Query with the validated data: raw input could carry operators like {$ne: null}.
    const existing = await context.players.findOne({
        fullName: data.fullName,
        born: data.born,
        country: data.country,
    });

    if (existing) {
        logger.warn(`Player already exists: ${data.fullName}, born ${data.born}`);
        return existing;
    }

    // @ts-ignore
    const result = await context.players.insertOne(data);
    clearPlayersCache(context);
    const inserted = await context.players.findOne({_id: result.insertedId});

    logger.info(`Inserted player: ${inserted?.name}`);
    return inserted;
}

export async function deletePlayerById(context: AppContext, id: string) {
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
    clearPlayersCache(context);
    if (!deletedPlayer.acknowledged) {
        logger.warn(`Failed to delete player with ID (${id})`);
        return null;
    }
    return deletedPlayer;
}
