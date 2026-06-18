import type { Response } from "express";

/** Success envelope: `{ data }` (spec §7). */
export function sendData<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ data });
}
