import { Router, type Router as RouterType } from "express";
import { paymentInitSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { paymentsController } from "./payments.controller.js";

export const paymentsRouter: RouterType = Router();

paymentsRouter.post(
  "/initialize",
  requireAuth,
  validate(paymentInitSchema),
  asyncHandler(paymentsController.initialize),
);

// Webhook is unauthenticated; integrity comes from the signature check.
paymentsRouter.post("/webhook", asyncHandler(paymentsController.webhook));
