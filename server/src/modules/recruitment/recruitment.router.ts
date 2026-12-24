import express, { Request, Response } from "express";
import { AppContext } from "../../context/types";
import { createActiveAuthMiddleware } from "../../middleware/auth-middleware";
import { createFeatureRequestLogger } from "../../middleware/feature-request-logger";
import { disablePrivateApiCaching } from "../../middleware/private-api-cache";
import { getAuthenticatedUserId, getRouteParam } from "../../shared/http";
import {
  createRecruitmentCandidate,
  deleteRecruitmentCandidate,
  getRecruitmentWorkspace,
  listRecruitmentCandidates,
  updateRecruitmentCandidate,
  updateRecruitmentWorkspace,
} from "./recruitment.controller";

export default function createRecruitmentRouter(context: AppContext) {
  const router = express.Router();
  router.use(disablePrivateApiCaching);
  router.use(createFeatureRequestLogger("recruitment"));
  router.use(createActiveAuthMiddleware(context));

  router.get("/candidates", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    return res.json(await listRecruitmentCandidates(context, userId));
  });

  router.get("/workspace", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    return res.json(await getRecruitmentWorkspace(context, userId));
  });

  router.put("/workspace", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    return res.json(
      await updateRecruitmentWorkspace(context, userId, req.body),
    );
  });

  router.post("/candidates", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    return res
      .status(201)
      .json(await createRecruitmentCandidate(context, userId, req.body));
  });

  router.put("/candidates/:id", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    return res.json(
      await updateRecruitmentCandidate(
        context,
        getRouteParam(req.params.id),
        userId,
        req.body,
      ),
    );
  });

  router.delete("/candidates/:id", async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    await deleteRecruitmentCandidate(
      context,
      getRouteParam(req.params.id),
      userId,
    );
    return res.status(204).send();
  });

  return router;
}
