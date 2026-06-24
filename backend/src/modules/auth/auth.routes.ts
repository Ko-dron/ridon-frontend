import { Router, type Router as RouterType } from "express";
import rateLimit from "express-rate-limit";
import {
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  refreshSchema,
  registerSchema,
} from "@ridon/shared";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { authController } from "./auth.controller.js";

// Tight limits on auth + OTP to blunt brute force / SMS abuse (spec §9).
const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true });
const otpLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 5, standardHeaders: true });

export const authRouter: RouterType = Router();

authRouter.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  asyncHandler(authController.register),
);
authRouter.post("/login", authLimiter, validate(loginSchema), asyncHandler(authController.login));
authRouter.post("/refresh", validate(refreshSchema), asyncHandler(authController.refresh));
authRouter.post("/logout", validate(refreshSchema), asyncHandler(authController.logout));
authRouter.post(
  "/otp/request",
  otpLimiter,
  validate(otpRequestSchema),
  asyncHandler(authController.requestOtp),
);
authRouter.post(
  "/otp/verify",
  otpLimiter,
  validate(otpVerifySchema),
  asyncHandler(authController.verifyOtp),
);
authRouter.get("/me", requireAuth, asyncHandler(authController.me));
