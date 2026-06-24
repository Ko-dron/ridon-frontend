import { Router, type Router as RouterType } from "express";
import { demandQuerySchema, fraudScoreSchema, routeOptimizeSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { intelligenceController } from "./intelligence.controller.js";

export const intelligenceRouter: RouterType = Router();

intelligenceRouter.use(requireAuth);

intelligenceRouter.get(
  "/demand",
  validate(demandQuerySchema, "query"),
  asyncHandler(intelligenceController.demand),
);
intelligenceRouter.post(
  "/route/optimize",
  validate(routeOptimizeSchema),
  asyncHandler(intelligenceController.optimizeRoute),
);
// Fraud scoring is an internal/ops tool — restrict to admins.
intelligenceRouter.post(
  "/fraud/score",
  requireRole("admin"),
  validate(fraudScoreSchema),
  asyncHandler(intelligenceController.fraudScore),
);
