import { Router, type Router as RouterType } from "express";
import { z } from "zod";
import { paginationSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { adminController } from "./admin.controller.js";

const verifyDriverSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
});

export const adminRouter: RouterType = Router();

adminRouter.use(requireAuth, requireRole("admin"));

adminRouter.get("/rides/live", asyncHandler(adminController.liveRides));
adminRouter.get("/drivers", validate(paginationSchema, "query"), asyncHandler(adminController.listDrivers));
adminRouter.patch(
  "/drivers/:id/verify",
  validate(verifyDriverSchema),
  asyncHandler(adminController.verifyDriver),
);
adminRouter.get("/users", validate(paginationSchema, "query"), asyncHandler(adminController.listUsers));
adminRouter.get("/metrics", asyncHandler(adminController.metrics));
adminRouter.get("/complaints", asyncHandler(adminController.complaints));
