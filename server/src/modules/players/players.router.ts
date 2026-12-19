import express, { Request, Response } from "express";
import {
  createPlayer,
  deletePlayerById,
  getPlayerById,
  getPlayersHighlights,
  getPlayers,
  getPlayersStats,
  searchPlayers,
  updateAllPlayers,
  updatePlayerFromWebSites,
} from "./players.controller";
import { AppContext } from "../../context/types";
import logger from "../../logger/logger";
import { createActiveAuthMiddleware } from "../../middleware/auth-middleware";
import { handleControllerError } from "../../middleware/controller-error-handler";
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

  // PUT /players/:id also scrapes live per request.
  const refreshRateLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

  router.get("/players", async (req: Request, res: Response) => {
    try {
      const players = await getPlayers(context);
      res.status(200).json(players);
    } catch (error) {
      logger.error("Failed to get players: ", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/players/stats", async (_req: Request, res: Response) => {
    try {
      const stats = await getPlayersStats(context);
      res.status(200).json(stats);
    } catch (error) {
      logger.error("Failed to get players stats: ", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/players/highlights", async (_req: Request, res: Response) => {
    try {
      const highlights = await getPlayersHighlights(context);
      res.status(200).json(highlights);
    } catch (error) {
      logger.error("Failed to get players highlights: ", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.get("/players/advanced", async (req: Request, res: Response) => {
    try {
      const result = await getAdvancedPlayers(
        context,
        req.query as Record<string, unknown>,
      );
      return res.status(200).json(result);
    } catch (error) {
      return handleControllerError("players", "advanced", error, req, res);
    }
  });

  router.get(
    "/players/compare",
    activeAuthMiddleware,
    async (req: Request, res: Response) => {
      try {
        const comparison = await comparePlayers(
          context,
          req.query as Record<string, unknown>,
        );
        return res.status(200).json(comparison);
      } catch (error) {
        return handleControllerError("players", "compare", error, req, res);
      }
    },
  );

  router.post(
    "/players/compare",
    activeAuthMiddleware,
    async (req: Request, res: Response) => {
      try {
        const comparison = await comparePlayers(
          context,
          req.body as Record<string, unknown>,
        );
        return res.status(200).json(comparison);
      } catch (error) {
        return handleControllerError("players", "compare", error, req, res);
      }
    },
  );

  // Authentifizierte Routen
  router.post(
    "/players",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const { data } = req.body;
      try {
        const player = await createPlayer(context, data);
        return res.status(200).json(player);
      } catch (error) {
        return handleControllerError("players", "create", error, req, res);
      }
    },
  );

  router.get(
    "/players/:id/history",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      try {
        const history = await getPlayerHistory(
          context,
          getRouteParam(req.params.id),
          req.query as Record<string, unknown>,
        );
        return res.status(200).json(history);
      } catch (error) {
        return handleControllerError("players", "get-history", error, req, res);
      }
    },
  );

  router.get(
    "/players/:id/similar",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      try {
        const result = await findSimilarPlayers(
          context,
          getRouteParam(req.params.id),
          req.query as Record<string, unknown>,
        );
        return res.status(200).json(result);
      } catch (error) {
        return handleControllerError("players", "find-similar", error, req, res);
      }
    },
  );

  router.get(
    "/players/:id",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      const playerId = getRouteParam(req.params.id);
      try {
        const player = await getPlayerById(context, playerId);
        if (!player) return res.status(404).json("not found player");
        return res.status(200).json(player);
      } catch (error) {
        return handleControllerError("players", "get-detail", error, req, res);
      }
    },
  );

  router.get(
    "/players/:id/reports",
    activeAuthMiddleware,
    async (req: Request, res: Response): Promise<any> => {
      try {
        const reports = await getPlayerReports(
          context,
          getRouteParam(req.params.id),
        );
        return res.status(200).json(reports);
      } catch (error) {
        return handleControllerError("players", "list-reports", error, req, res);
      }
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
      try {
        const report = await upsertPlayerReport(
          context,
          getRouteParam(req.params.id),
          userId,
          req.body,
        );
        return res.status(201).json(report);
      } catch (error) {
        return handleControllerError("players", "create-report", error, req, res);
      }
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
      try {
        const report = await updateScoutingReport(
          context,
          getRouteParam(req.params.reportId),
          userId,
          req.body,
        );
        return res.status(200).json(report);
      } catch (error) {
        return handleControllerError("players", "update-report", error, req, res);
      }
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
      try {
        await deleteScoutingReport(
          context,
          getRouteParam(req.params.reportId),
          userId,
        );
        return res.status(204).send();
      } catch (error) {
        return handleControllerError("players", "delete-report", error, req, res);
      }
    },
  );

  router.put(
    "/players/:id",
    activeAuthMiddleware,
    refreshRateLimiter,
    async (req: Request, res: Response): Promise<any> => {
      const playerId = getRouteParam(req.params.id);
      try {
        const player = await updatePlayerFromWebSites(context, playerId);
        if (!player) return res.status(404).json("not found player");
        return res.status(202).json(player);
      } catch (error) {
        return handleControllerError("players", "update-player", error, req, res);
      }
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
      try {
        return res.json(await searchCatalogue(context, name.trim()));
      } catch (error) {
        return handleControllerError("players", "catalogue", error, req, res);
      }
    },
  );

  router.post("/search", searchRateLimiter, searchGlobalRateLimiter, (req, res, next) => {
    if (process.env.PLAYERELO_API_KEY && req.headers.authorization) return activeAuthMiddleware(req, res, next);
    next();
  }, async (req: Request, res: Response): Promise<any> => {
    const { name } = req.body;
    try {
      if (
        typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100
      ) {
        return res.status(400).json({ error: "Invalid name parameter" });
      }

      const foundedPlayers = await searchPlayers(context, name.trim());
      res.status(200).json(getAuthenticatedUserId(req) ? await addPlayerElo(name.trim(), foundedPlayers) : foundedPlayers);
    } catch (error) {
      logger.error("Search Failed with error: ", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.delete(
    "/players/:id",
    activeAuthMiddleware,
    requireRole(context, ["admin"]),
    async (req: Request, res: Response): Promise<any> => {
      const playerId = getRouteParam(req.params.id);
      try {
        const player = await deletePlayerById(context, playerId);
        if (!player) return res.status(404).json("not found player");
        return res.status(204).send();
      } catch (error) {
        return handleControllerError("players", "delete-player", error, req, res);
      }
    },
  );

  router.put(
    "/update-players",
    activeAuthMiddleware,
    requireRole(context, ["admin"]),
    async (_req: Request, res: Response) => {
      try {
        const updatedPlayers = await updateAllPlayers(context);
        res.status(200).json({
          message: `Successfully updated ${updatedPlayers.length} players`,
          players: updatedPlayers,
        });
      } catch (error) {
        logger.error("Failed to update all players: ", error);
        res.status(500).json({ error: "Internal server error" });
      }
    },
  );

  return router;
};

export default createPlayersRouter;
