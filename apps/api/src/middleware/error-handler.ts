import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";
import { isProd } from "../env.js";
import { logger } from "../config/logger.js";

/** 404 fallback for unmatched routes. */
export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "not_found", message: "Route not found" } });
}

/**
 * Centralized error handler. Emits the `{ error: { code, message, details? } }`
 * envelope and never leaks stack traces in production (spec §9).
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  logger.error({ err }, "Unhandled error");
  res.status(500).json({
    error: {
      code: "internal_error",
      message: "Something went wrong",
      ...(isProd ? {} : { details: err instanceof Error ? err.message : String(err) }),
    },
  });
}
