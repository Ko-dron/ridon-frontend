import { Router, type Router as RouterType } from "express";
import { addMemberSchema, createOrgSchema, statementQuerySchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { organizationsController } from "./organizations.controller.js";

export const organizationsRouter: RouterType = Router();

organizationsRouter.use(requireAuth);

organizationsRouter.post("/", validate(createOrgSchema), asyncHandler(organizationsController.create));
organizationsRouter.get("/", asyncHandler(organizationsController.list));
organizationsRouter.get("/:id", asyncHandler(organizationsController.get));

organizationsRouter.post(
  "/:id/members",
  validate(addMemberSchema),
  asyncHandler(organizationsController.addMember),
);
organizationsRouter.delete("/:id/members/:userId", asyncHandler(organizationsController.removeMember));

organizationsRouter.post("/:id/rides/:rideId", asyncHandler(organizationsController.chargeRide));
organizationsRouter.get(
  "/:id/statement",
  validate(statementQuerySchema, "query"),
  asyncHandler(organizationsController.statement),
);
