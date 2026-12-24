import express, { Request, Response } from "express";
import {
  createPlayer,
  deletePlayerById,
  getPlayerById,
  getPlayers,
} from "./players.controller";
import { cachePlayers } from "./players-cache";
import { searchPlayers } from "./player-search.controller";
import { getPlayersHighlights, getPlayersStats } from "./player-stats.controller";
import { updateAllPlayers, updatePlayerFromWebSites } from "./player-update.controller";
import { AppContext } from "../../context/types";
import { createActiveAuthMiddleware } from "../../middleware/auth-middleware";
import { createFeatureRequestLogger } from "../../middleware/feature-request-logger";
import {
  comparePlayers,
  findSimilarPlayers,
  getAdvancedPlayers,
} from "./player-query.controller";
import {
  deleteScoutingReport,
  getPlayerHistory,
  getPlayerReports,
  updateScoutingReport,
  upsertPlayerReport,
} from "./scouting.controller";
import { getAuthenticatedUserId, getRouteParam } from "../../shared/http";
import { requireRole } from "../../middleware/role-middleware";
import { createRateLimiter } from "../../middleware/rate-limit";
import { addPlayerElo } from "../../scraper/player-elo";
import { searchCatalogue } from "./catalogue-search";

const createPlayersRouter = (context: AppContext) => {
  const router = express.Router();
  router.use(createFeatureRequestLogger("players"));
  const activeAuthMiddleware = createActiveAuthMiddleware(context);
  // Only an explicit search can fall back to external providers.
  // ponytail: the global cap lets one abuser exhaust search for everyone; add
  // auth on /search (clients already gate it in the UI) if that ever happens.
  const searchRateLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 20 });
  const searchGlobalRateLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 300,
    keyGenerator: () => "global",
  });

  // Refreshing legacy profiles can call external providers.
  const refreshRateLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

  router.get("/players", async (req: Request, res: Response) => {
    const players = await cachePlayers(context, "list", () => getPlayers(context));
    res.status(200).json(players);
  });

  router.get("/players/stats", async (_req: Request, res: Response) => {
    const stats = await cachePlayers(context, "stats", () => getPlayersStats(context));
    res.status(200).json(stats);
  });

  router.get("/players/highlights", async (_req: Request, res: Response) => {
    const highlights = await cachePlayers(context, "highlights", () =>
      getPlayersHighlights(context),
    );
    res.status(200).json(highlights);
  });

  router.get("/players/advanced", async (req: Request, res: Response) => {
    const result = await getAdvancedPlayers(
      context,
      req.query as Record<string, unknown>,
    );
    return res.status(200).json(result);
  });

  router.get(
    "/players/compare",
    activeAuthMiddleware,
    async (req: Request, res: Response) => {
      const comparison = await comparePlayers(
        context,
        req.query as Record<string, unknown>,
      );
      return res.status(200).json(comparison);
    },
  );

  router.post(
    "/players/compare",
    activeAuthMiddleware,
    async (req: Request, res: Response) => {
      const comparison = await comparePlayers(
        context,
        req.body as Record<string, unknown>,
      );
      return res.status(200).json(comparison);
    },
  );

  // Authentifizierte Routen
  router.post(
    "/players",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const player = await createPlayer(context, req.body?.data);
      return res.status(200).json(player);
    },
  );

  router.get(
    "/players/:id/history",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const history = await getPlayerHistory(
        context,
        getRouteParam(req.params.id),
        req.query as Record<string, unknown>,
      );
      return res.status(200).json(history);
    },
  );

  router.get(
    "/players/:id/similar",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const result = await findSimilarPlayers(
        context,
        getRouteParam(req.params.id),
        req.query as Record<string, unknown>,
      );
      return res.status(200).json(result);
    },
  );

  router.get(
    "/players/:id",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const playerId = getRouteParam(req.params.id);
      const player = await getPlayerById(context, playerId);
      if (!player) return res.status(404).json("not found player");
      return res.status(200).json(player);
    },
  );

  router.get(
    "/players/:id/reports",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const reports = await getPlayerReports(
        context,
        getRouteParam(req.params.id),
      );
      return res.status(200).json(reports);
    },
  );

  router.post(
    "/players/:id/reports",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const userId = getAuthenticatedUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const report = await upsertPlayerReport(
        context,
        getRouteParam(req.params.id),
        userId,
        req.body,
      );
      return res.status(201).json(report);
    },
  );

  router.put(
    "/reports/:reportId",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const userId = getAuthenticatedUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      const report = await updateScoutingReport(
        context,
        getRouteParam(req.params.reportId),
        userId,
        req.body,
      );
      return res.status(200).json(report);
    },
  );

  router.delete(
    "/reports/:reportId",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const userId = getAuthenticatedUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      await deleteScoutingReport(
        context,
        getRouteParam(req.params.reportId),
        userId,
      );
      return res.status(204).send();
    },
  );

  router.put(
    "/players/:id",
    activeAuthMiddleware,
    refreshRateLimiter,
    async (req: Request, res: Response): Promise<any> => {
      const playerId = getRouteParam(req.params.id);
      const player = await updatePlayerFromWebSites(context, playerId);
      if (!player) return res.status(404).json("not found player");
      return res.status(202).json(player);
    },
  );

  // Banner text for the search pages, toggled from Render without a client release.
  router.get("/search/status", (_req: Request, res: Response) => {
    res.json({ notice: process.env.SEARCH_NOTICE?.trim() || null });
  });

  // Suggestions only consult the local catalogue. Typing cannot spend a provider's quota.
  router.get(
    "/search/transfermarkt",
    createRateLimiter({ windowMs: 60_000, max: 90 }),
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const name = req.query.name;
      if (typeof name !== "string" || name.trim().length < 3 || name.length > 100) {
        return res.status(400).json({ error: "Invalid name parameter" });
      }
      return res.json(await searchCatalogue(context, name.trim()));
    },
  );

  router.post("/search", searchRateLimiter, searchGlobalRateLimiter, (req, res, next) => {
    if (process.env.PLAYERELO_API_KEY && req.headers.authorization) return activeAuthMiddleware(req, res, next);
    next();
  }, async (req: Request, res: Response): Promise<any> => {
    const name = req.body?.name;
    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({ error: "Invalid name parameter" });
    }

    const foundedPlayers = await searchPlayers(context, name.trim());
    res.status(200).json(getAuthenticatedUserId(req) ? await addPlayerElo(name.trim(), foundedPlayers) : foundedPlayers);
  });

  router.delete(
    "/players/:id",
    activeAuthMiddleware,
    requireRole(context, ["admin"]),
    async (req: Request, res: Response): Promise<any> => {
      const playerId = getRouteParam(req.params.id);
      const player = await deletePlayerById(context, playerId);
      if (!player) return res.status(404).json("not found player");
      return res.status(204).send();
    },
  );

  router.put(
    "/update-players",
    activeAuthMiddleware,
    requireRole(context, ["admin"]),
    async (_req: Request, res: Response) => {
      res.status(200).json(await updateAllPlayers(context));
    },
  );

  return router;
};

export default createPlayersRouter;
