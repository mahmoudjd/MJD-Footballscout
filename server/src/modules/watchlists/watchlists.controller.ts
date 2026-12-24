import {ObjectId, type UpdateFilter} from "mongodb";
import {z} from "zod";
import {AppContext} from "../../context/types";
import {type Watchlist, WatchlistInputSchema} from "./watchlist.model";
import {ApiError} from "../../middleware/customErrors";

// App versions that are already installed still send a single `playerId`.
const WatchlistPlayerMutationSchema = z.union([
    z.object({playerIds: z.array(z.string().min(1)).min(1).max(200)}),
    z.object({playerId: z.string().min(1)}).transform(({playerId}) => ({playerIds: [playerId]})),
]);

const WatchlistReorderSchema = z.object({
    playerIds: z.array(z.string().min(1)).default([]),
});

function toSerializedWatchlist(watchlist: any) {
    return {
        ...watchlist,
        _id: String(watchlist._id),
    };
}

async function ensureWatchlist(context: AppContext, watchlistId: string, userId: string) {
    if (!ObjectId.isValid(watchlistId)) {
        throw new ApiError(400, "Invalid watchlist id");
    }

    const watchlist = await context.watchlists.findOne({_id: new ObjectId(watchlistId), userId});
    if (!watchlist) {
        throw new ApiError(404, "Watchlist not found");
    }

    return watchlist;
}

/** Changes the user's watchlist in one atomic step, so parallel requests cannot overwrite each other. */
async function applyToWatchlist(
    context: AppContext,
    watchlistId: string,
    userId: string,
    update: UpdateFilter<Watchlist>,
) {
    if (!ObjectId.isValid(watchlistId)) {
        throw new ApiError(400, "Invalid watchlist id");
    }

    const updated = await context.watchlists.findOneAndUpdate(
        {_id: new ObjectId(watchlistId), userId},
        update,
        {returnDocument: "after"},
    );
    if (!updated) {
        throw new ApiError(404, "Watchlist not found");
    }

    return toSerializedWatchlist(updated);
}

function uniqueIds(ids: string[]) {
    return Array.from(new Set(ids));
}

export async function listWatchlists(context: AppContext, userId: string) {
    const watchlists = await context.watchlists
        .find({userId})
        .sort({updatedAt: -1})
        .toArray();

    return watchlists.map((watchlist) => ({
        ...toSerializedWatchlist(watchlist),
        playerCount: watchlist.playerIds?.length || 0,
    }));
}

export async function getWatchlist(context: AppContext, watchlistId: string, userId: string) {
    const watchlist = await ensureWatchlist(context, watchlistId, userId);
    const playerIds = uniqueIds((watchlist.playerIds || []).filter(Boolean));
    const objectIds = playerIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
    const players = objectIds.length > 0
        ? await context.players.find({_id: {$in: objectIds}}).toArray()
        : [];

    const byId = new Map(players.map((player) => [String(player._id), player]));
    const orderedPlayers = playerIds.map((playerId) => byId.get(playerId)).filter(Boolean);

    return {
        ...toSerializedWatchlist(watchlist),
        players: orderedPlayers,
    };
}

export async function createWatchlist(context: AppContext, userId: string, payload: unknown) {
    const parsed = WatchlistInputSchema.parse(payload);
    const now = new Date();

    const created = {
        userId,
        name: parsed.name,
        description: parsed.description || "",
        playerIds: [] as string[],
        createdAt: now,
        updatedAt: now,
    };

    const result = await context.watchlists.insertOne(created as any);
    return toSerializedWatchlist({...created, _id: result.insertedId});
}

export async function updateWatchlist(context: AppContext, watchlistId: string, userId: string, payload: unknown) {
    const parsed = WatchlistInputSchema.parse(payload);
    return applyToWatchlist(context, watchlistId, userId, {
        $set: {
            name: parsed.name,
            description: parsed.description || "",
            updatedAt: new Date(),
        },
    });
}

export async function deleteWatchlist(context: AppContext, watchlistId: string, userId: string) {
    const watchlist = await ensureWatchlist(context, watchlistId, userId);
    const deleted = await context.watchlists.deleteOne({_id: watchlist._id});
    if (!deleted.acknowledged) {
        throw new ApiError(500, "Failed to delete watchlist");
    }
}

/** Adds all players or, if one of them does not exist, none. */
export async function addPlayersToWatchlist(
    context: AppContext,
    watchlistId: string,
    userId: string,
    payload: unknown,
) {
    const playerIds = uniqueIds(WatchlistPlayerMutationSchema.parse(payload).playerIds);
    if (!playerIds.every((playerId) => ObjectId.isValid(playerId))) {
        throw new ApiError(400, "Invalid player id");
    }

    const existing = await context.players.countDocuments({
        _id: {$in: playerIds.map((playerId) => new ObjectId(playerId))},
    });
    if (existing !== playerIds.length) {
        throw new ApiError(404, "Player not found");
    }

    return applyToWatchlist(context, watchlistId, userId, {
        $addToSet: {playerIds: {$each: playerIds}},
        $set: {updatedAt: new Date()},
    });
}

export async function removePlayerFromWatchlist(context: AppContext, watchlistId: string, userId: string, playerId: string) {
    return applyToWatchlist(context, watchlistId, userId, {
        $pull: {playerIds: playerId},
        $set: {updatedAt: new Date()},
    });
}

export async function reorderWatchlistPlayers(
    context: AppContext,
    watchlistId: string,
    userId: string,
    payload: unknown,
) {
    const parsed = WatchlistReorderSchema.parse(payload);
    const requested = uniqueIds(parsed.playerIds);

    // The new order depends on the stored list: write only if it is still the one we read.
    for (let attempt = 0; attempt < 5; attempt++) {
        const watchlist = await ensureWatchlist(context, watchlistId, userId);
        const current = watchlist.playerIds || [];
        const ordered = requested.filter((id) => current.includes(id));
        const missingTail = current.filter((id) => !ordered.includes(id));

        const updated = await context.watchlists.findOneAndUpdate(
            {_id: watchlist._id, userId, playerIds: watchlist.playerIds},
            {$set: {playerIds: [...ordered, ...missingTail], updatedAt: new Date()}},
            {returnDocument: "after"},
        );
        if (updated) return toSerializedWatchlist(updated);
    }

    throw new ApiError(409, "Watchlist was changed at the same time. Please try again.");
}
