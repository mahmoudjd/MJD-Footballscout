import express from "express";
import type { AppContext } from "../../context/types";
import { createAuthServices } from "./auth-services";
import { registerMfaRoutes } from "./mfa.routes";
import { registerPasswordRoutes } from "./password.routes";
import { registerProfileRoutes } from "./profile.routes";
import { registerRegistrationRoutes } from "./registration.routes";
import { registerSessionRoutes } from "./session.routes";

export default function createAuthRouter(context: AppContext) {
  const router = express.Router();
  const services = createAuthServices(context);

  registerSessionRoutes(router, services);
  registerRegistrationRoutes(router, services);
  registerPasswordRoutes(router, services);
  registerMfaRoutes(router, services);
  registerProfileRoutes(router, services);

  return router;
}
