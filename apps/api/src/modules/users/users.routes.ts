import { Router, type Router as RouterType } from "express";
import { trustedContactSchema, updateProfileSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { usersController } from "./users.controller.js";

export const usersRouter: RouterType = Router();

usersRouter.use(requireAuth);

usersRouter.patch("/me", validate(updateProfileSchema), asyncHandler(usersController.updateMe));
usersRouter.get("/me/trusted-contacts", asyncHandler(usersController.listContacts));
usersRouter.post(
  "/me/trusted-contacts",
  validate(trustedContactSchema),
  asyncHandler(usersController.addContact),
);
usersRouter.delete("/me/trusted-contacts/:id", asyncHandler(usersController.deleteContact));
