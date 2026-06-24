import express, { type Express } from "express";
import helmet from "helmet";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { randomUUID } from "node:crypto";
import { corsOrigins } from "./env.js";
import { logger } from "./config/logger.js";
import { apiRouter } from "./routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins, // allowlist only (spec §7, §9)
      credentials: true,
    }),
  );
  app.use(
    express.json({
      limit: "1mb",
      // Stash raw bytes so the Paystack webhook can verify its HMAC signature.
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf;
      },
    }),
  );
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req.headers["x-request-id"] as string) ?? randomUUID(),
    }),
  );

  app.get("/", (_req, res) => res.json({ data: { name: "Ridon API", version: "v1" } }));
  app.use("/api/v1", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
