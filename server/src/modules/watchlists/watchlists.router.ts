import express, { Request, Response } from "express";
import { AppContext } from "../../context/types";
import { createActiveAuthMiddleware } from "../../middleware/auth-middleware";
import { createFeatureRequestLogger } from "../../middleware/feature-request-logger";
import { disablePrivateApiCaching } from "../../middleware/private-api-cache";
import { getAuthenticatedUserId, getRouteParam } from "../../shared/http";
import {
  addPlayersToWatchlist,
  createWatchlist,
  deleteWatchlist,
  getWatchlist,
  listWatchlists,
  removePlayerFromWatchlist,
  reorderWatchlistPlayers,
  updateWatchlist,
} from "./watchlists.controller";

export default function createWatchlistsRouter(context: AppContext) {
  const router = express.Router();
  router.use(disablePrivateApiCaching);
  router.use(createFeatureRequestLogger("watchlist"));
  router.use(createActiveAuthMiddleware(context));

  router.get("/", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const watchlists = await listWatchlists(context, userId);
    return res.status(200).json(watchlists);
  });

  router.post("/", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const watchlist = await createWatchlist(context, userId, req.body);
    return res.status(201).json(watchlist);
  });

  router.get("/:id", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const watchlist = await getWatchlist(
      context,
      getRouteParam(req.params.id),
      userId,
    );
    return res.status(200).json(watchlist);
  });

  router.put("/:id", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const watchlist = await updateWatchlist(
      context,
      getRouteParam(req.params.id),
      userId,
      req.body,
    );
    return res.status(200).json(watchlist);
  });

  router.delete("/:id", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    await deleteWatchlist(context, getRouteParam(req.params.id), userId);
    return res.status(204).send();
  });

  router.post("/:id/players", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const watchlist = await addPlayersToWatchlist(
      context,
      getRouteParam(req.params.id),
      userId,
      req.body,
    );
    return res.status(200).json(watchlist);
  });

  router.delete(
    "/:id/players/:playerId",
    async (req: Request, res: Response) => {
      const userId = getAuthenticatedUserId(req);
      if (!userId) return res.status(401).json({ error: "Unauthorized" });
      const watchlist = await removePlayerFromWatchlist(
        context,
        getRouteParam(req.params.id),
        userId,
        getRouteParam(req.params.playerId),
      );
      return res.status(200).json(watchlist);
    },
  );

  router.put("/:id/players/reorder", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const watchlist = await reorderWatchlistPlayers(
      context,
      getRouteParam(req.params.id),
      userId,
      req.body,
    );
    return res.status(200).json(watchlist);
  });

  return router;
}
