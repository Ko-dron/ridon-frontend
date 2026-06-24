import { Router, type Router as RouterType } from "express";
import {
  driverLocationSchema,
  driverOnboardSchema,
  driverStatusSchema,
  nearbyRentalsSchema,
} from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { driversController } from "./drivers.controller.js";

export const driversRouter: RouterType = Router();

driversRouter.use(requireAuth);

// Any authenticated user (e.g. a passenger) can see nearby online drivers on the map.
driversRouter.get(
  "/nearby",
  validate(nearbyRentalsSchema, "query"),
  asyncHandler(driversController.nearby),
);

// Everything below is driver-only.
driversRouter.use(requireRole("driver"));

driversRouter.get("/me", asyncHandler(driversController.me));
driversRouter.post("/onboard", validate(driverOnboardSchema), asyncHandler(driversController.onboard));
driversRouter.patch("/status", validate(driverStatusSchema), asyncHandler(driversController.setStatus));
driversRouter.patch(
  "/location",
  validate(driverLocationSchema),
  asyncHandler(driversController.setLocation),
);
driversRouter.get("/earnings", asyncHandler(driversController.earnings));
driversRouter.get("/heatmap", asyncHandler(driversController.heatmap));
driversRouter.get("/forecast", asyncHandler(driversController.forecast));
