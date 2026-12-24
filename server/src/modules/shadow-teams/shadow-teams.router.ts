import express, {Request, Response} from "express";
import {AppContext} from "../../context/types";
import {createActiveAuthMiddleware} from "../../middleware/auth-middleware";
import {createFeatureRequestLogger} from "../../middleware/feature-request-logger";
import {disablePrivateApiCaching} from "../../middleware/private-api-cache";
import {getAuthenticatedUserId, getRouteParam} from "../../shared/http";
import {
    createShadowTeam,
    deleteShadowTeam,
    getShadowTeam,
    listShadowTeams,
    updateShadowTeam,
} from "./shadow-teams.controller";

export default function createShadowTeamsRouter(context: AppContext) {
    const router = express.Router();
    router.use(disablePrivateApiCaching);
    router.use(createFeatureRequestLogger("shadow-team"));
    router.use(createActiveAuthMiddleware(context));

    router.get("/", async (req: Request, res: Response) => {
        const userId = getAuthenticatedUserId(req);
        if (!userId) return res.status(401).json({error: "Unauthorized"});
        return res.status(200).json(await listShadowTeams(context, userId));
    });

    router.post("/", async (req: Request, res: Response) => {
        const userId = getAuthenticatedUserId(req);
        if (!userId) return res.status(401).json({error: "Unauthorized"});
        return res.status(201).json(await createShadowTeam(context, userId, req.body));
    });

    router.get("/:id", async (req: Request, res: Response) => {
        const userId = getAuthenticatedUserId(req);
        if (!userId) return res.status(401).json({error: "Unauthorized"});
        return res.status(200).json(await getShadowTeam(context, getRouteParam(req.params.id), userId));
    });

    router.put("/:id", async (req: Request, res: Response) => {
        const userId = getAuthenticatedUserId(req);
        if (!userId) return res.status(401).json({error: "Unauthorized"});
        return res
            .status(200)
            .json(await updateShadowTeam(context, getRouteParam(req.params.id), userId, req.body));
    });

    router.delete("/:id", async (req: Request, res: Response) => {
        const userId = getAuthenticatedUserId(req);
        if (!userId) return res.status(401).json({error: "Unauthorized"});
        await deleteShadowTeam(context, getRouteParam(req.params.id), userId);
        return res.status(204).send();
    });

    return router;
}
