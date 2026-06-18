import { Router, type Router as RouterType } from "express";
import { subscribeSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { subscriptionsController } from "./subscriptions.controller.js";

export const subscriptionsRouter: RouterType = Router();

subscriptionsRouter.use(requireAuth);

subscriptionsRouter.get("/plans", asyncHandler(subscriptionsController.plans));

// Subscriptions are a driver-only revenue feature (spec §13).
subscriptionsRouter.get("/me", requireRole("driver"), asyncHandler(subscriptionsController.mine));
subscriptionsRouter.post(
  "/",
  requireRole("driver"),
  validate(subscribeSchema),
  asyncHandler(subscriptionsController.subscribe),
);
subscriptionsRouter.post(
  "/:id/cancel",
  requireRole("driver"),
  asyncHandler(subscriptionsController.cancel),
);
