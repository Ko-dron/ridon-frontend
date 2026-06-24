import { Router, type Router as RouterType } from "express";
import {
  confirmDeliverySchema,
  createDeliverySchema,
  deliveryStatusUpdateSchema,
  paginationSchema,
} from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { deliveriesController } from "./deliveries.controller.js";

export const deliveriesRouter: RouterType = Router();

deliveriesRouter.use(requireAuth);

deliveriesRouter.post("/", validate(createDeliverySchema), asyncHandler(deliveriesController.create));
deliveriesRouter.get("/", validate(paginationSchema, "query"), asyncHandler(deliveriesController.list));
deliveriesRouter.get("/:id", asyncHandler(deliveriesController.get));

deliveriesRouter.post("/:id/accept", requireRole("driver"), asyncHandler(deliveriesController.accept));
deliveriesRouter.post(
  "/:id/status",
  requireRole("driver"),
  validate(deliveryStatusUpdateSchema),
  asyncHandler(deliveriesController.advance),
);
deliveriesRouter.post(
  "/:id/confirm",
  requireRole("driver"),
  validate(confirmDeliverySchema),
  asyncHandler(deliveriesController.confirm),
);
deliveriesRouter.post("/:id/cancel", asyncHandler(deliveriesController.cancel));
