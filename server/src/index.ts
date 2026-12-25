import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import { checkEnv } from "./config/check-env";
import { createContext } from "./context/context";
import logger from "./logger/logger";
import { getCatalogue } from "./scraper/transfermarkt";
import { errorHandler } from "./middleware/error-handler";
import { licensedPhotosOnly } from "./middleware/licensed-photos";
import createPlayersRouter from "./modules/players/players.router";
import createAuthRouter from "./modules/auth/auth.router";
import createWatchlistsRouter from "./modules/watchlists/watchlists.router";
import { startPlayersAutoUpdateScheduler } from "./jobs/playersAutoUpdateScheduler";
import createShadowTeamsRouter from "./modules/shadow-teams/shadow-teams.router";
import createRecruitmentRouter from "./modules/recruitment/recruitment.router";
import { startOnboardingEmailScheduler } from "./jobs/onboardingEmailScheduler";

async function startServer() {
    if (process.env.NODE_ENV !== "production") {
        dotenv.config({path: process.env.DOTENV_CONFIG_PATH || ".env"});
    }
    for (const warning of checkEnv()) logger.warn(`[config] ${warning}`);
    const PORT = process.env.PORT ?? 8080;

    const context = await createContext({ mongoURI: process.env.MONGOURI! });

    const server = express();
    // Render terminates TLS in front of us: trust exactly that one hop so req.ip
    // is the real client and a client-supplied X-Forwarded-For can't override it.
    server.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? 1));

    server.set("json replacer", licensedPhotosOnly);

    server.use(cors({
        origin: process.env.NODE_ENV === "production" ? (process.env.CLIENT_URL || "_") : "*",
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Accept", "Authorization"],
        credentials: true,
        maxAge: 7200, // Browsers ask again before every request after 5 seconds otherwise.
    }));

    server.use(helmet());
    server.use(cookieParser());
    server.use(compression());
    server.use(express.json());
    server.use(express.urlencoded({ extended: true }));

    server.use("/", createPlayersRouter(context));
    server.use("/watchlists", createWatchlistsRouter(context));
    server.use("/shadow-teams", createShadowTeamsRouter(context));
    server.use("/recruitment", createRecruitmentRouter(context));
    server.use("/auth", createAuthRouter(context));
    server.use(errorHandler);

    const stopPlayersAutoUpdateScheduler = startPlayersAutoUpdateScheduler(context);
    const stopOnboardingEmailScheduler = startOnboardingEmailScheduler(context);

    const httpServer = server.listen(PORT, () => {
        logger.info(`✅ [server]: Server is running on PORT: ${PORT}`);
        void getCatalogue(); // Load it now so that the first visitor does not wait for it.
    });

    const gracefulShutdown = (signal: string) => {
        logger.info(`🛑 [server]: Received ${signal}. Shutting down...`);
        stopPlayersAutoUpdateScheduler();
        stopOnboardingEmailScheduler();
        httpServer.close(() => {
            logger.info("✅ [server]: HTTP server closed.");
            process.exit(0);
        });
    };

    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
}

startServer().catch((error) => {
    logger.error(`❌ [server]: Startup failed: ${error}`);
    process.exit(1);
});
