import { Router, type Router as RouterType } from "express";
import { paginationSchema, walletTopupSchema } from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { walletController } from "./wallet.controller.js";

export const walletRouter: RouterType = Router();

walletRouter.use(requireAuth);

walletRouter.get("/", asyncHandler(walletController.get));
walletRouter.post("/topup", validate(walletTopupSchema), asyncHandler(walletController.topup));
walletRouter.get(
  "/transactions",
  validate(paginationSchema, "query"),
  asyncHandler(walletController.transactions),
);
