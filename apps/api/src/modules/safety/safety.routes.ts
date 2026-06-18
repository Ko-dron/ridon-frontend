import { Router, type Router as RouterType } from "express";
import { safetyEventSchema, sosSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { safetyController } from "./safety.controller.js";

export const safetyRouter: RouterType = Router();

safetyRouter.use(requireAuth);

safetyRouter.post("/sos", validate(sosSchema), asyncHandler(safetyController.sos));
safetyRouter.post("/events", validate(safetyEventSchema), asyncHandler(safetyController.logEvent));
safetyRouter.get("/events", asyncHandler(safetyController.list));
safetyRouter.post("/events/:id/resolve", asyncHandler(safetyController.resolve));
