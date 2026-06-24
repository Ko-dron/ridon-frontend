import { Router, type Router as RouterType } from "express";
import {
  acceptBidSchema,
  cancelRideSchema,
  createRideSchema,
  paginationSchema,
  placeBidSchema,
  rateRideSchema,
  rideQuoteSchema,
} from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { ridesController } from "./rides.controller.js";

export const ridesRouter: RouterType = Router();

/** Public read-only trip-share view (spec §9). Must precede the auth gate. */
ridesRouter.get("/share/:token", asyncHandler(ridesController.sharedView));

ridesRouter.use(requireAuth);

ridesRouter.post("/quote", validate(rideQuoteSchema), asyncHandler(ridesController.quote));
ridesRouter.post("/", validate(createRideSchema), asyncHandler(ridesController.create));
ridesRouter.get("/", validate(paginationSchema, "query"), asyncHandler(ridesController.list));
ridesRouter.get("/:id", asyncHandler(ridesController.get));

ridesRouter.get("/:id/bids", asyncHandler(ridesController.listBids));
ridesRouter.post(
  "/:id/bids",
  requireRole("driver"),
  validate(placeBidSchema),
  asyncHandler(ridesController.placeBid),
);
ridesRouter.post(
  "/:id/accept-bid",
  validate(acceptBidSchema),
  asyncHandler(ridesController.acceptBid),
);
ridesRouter.post("/:id/cancel", validate(cancelRideSchema), asyncHandler(ridesController.cancel));
ridesRouter.post("/:id/start", requireRole("driver"), asyncHandler(ridesController.start));
ridesRouter.post("/:id/complete", requireRole("driver"), asyncHandler(ridesController.complete));
ridesRouter.post("/:id/rate", validate(rateRideSchema), asyncHandler(ridesController.rate));
ridesRouter.get("/:id/share", asyncHandler(ridesController.share));
