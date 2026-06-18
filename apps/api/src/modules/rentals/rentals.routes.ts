import { Router, type Router as RouterType } from "express";
import {
  endRentalSchema,
  nearbyRentalsSchema,
  paginationSchema,
  unlockRentalSchema,
} from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { rentalsController } from "./rentals.controller.js";

export const rentalsRouter: RouterType = Router();

rentalsRouter.use(requireAuth);

rentalsRouter.get(
  "/vehicles",
  validate(nearbyRentalsSchema, "query"),
  asyncHandler(rentalsController.nearby),
);
rentalsRouter.post("/unlock", validate(unlockRentalSchema), asyncHandler(rentalsController.unlock));
rentalsRouter.get("/", validate(paginationSchema, "query"), asyncHandler(rentalsController.list));
rentalsRouter.get("/:id", asyncHandler(rentalsController.get));
rentalsRouter.post("/:id/end", validate(endRentalSchema), asyncHandler(rentalsController.end));
