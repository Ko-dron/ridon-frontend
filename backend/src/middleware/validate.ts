import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { badRequest } from "../lib/errors.js";

type Part = "body" | "query" | "params";

/** Validate a request part against a Zod schema; replaces it with parsed data. */
export function validate(schema: ZodSchema, part: Part = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      return next(badRequest("Validation failed", result.error.flatten()));
    }
    // Reassign parsed/coerced data so handlers consume clean input.
    Object.assign(req[part] as object, result.data);
    next();
  };
}
