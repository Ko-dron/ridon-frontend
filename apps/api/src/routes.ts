import { Router, type Router as RouterType } from "express";
import { authRouter } from "./modules/auth/auth.routes.js";

/** Mounts all /api/v1 resource routers. Grows per phase (spec §7). */
export const apiRouter: RouterType = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ data: { status: "ok", ts: new Date().toISOString() } });
});

apiRouter.use("/auth", authRouter);
