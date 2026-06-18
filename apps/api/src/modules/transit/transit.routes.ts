import { Router, type Router as RouterType } from "express";
import { journeyQuerySchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { transitController } from "./transit.controller.js";

export const transitRouter: RouterType = Router();

transitRouter.use(requireAuth);

transitRouter.get("/journey", validate(journeyQuerySchema, "query"), asyncHandler(transitController.journey));
transitRouter.get("/routes", asyncHandler(transitController.routes));
transitRouter.get("/routes/:id", asyncHandler(transitController.route));
