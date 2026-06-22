import { z } from "zod";
import { placeSchema } from "./geo";

/** GET /intelligence/demand — predicted demand + suggested surge at a point. */
export const demandQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});
export type DemandQuery = z.infer<typeof demandQuerySchema>;

/** POST /intelligence/route/optimize — order multi-stop waypoints. */
export const routeOptimizeSchema = z.object({
  stops: z.array(placeSchema).min(2).max(12),
});
export type RouteOptimizeInput = z.infer<typeof routeOptimizeSchema>;

/** POST /intelligence/fraud/score — risk-score account/ride signals (admin). */
export const fraudScoreSchema = z.object({
  accountAgeDays: z.number().min(0).optional(),
  ridesLast24h: z.number().int().min(0).optional(),
  cancelRate: z.number().min(0).max(1).optional(),
  distinctDevices: z.number().int().min(0).optional(),
  paymentFailures: z.number().int().min(0).optional(),
  locationMismatch: z.boolean().optional(),
});
export type FraudScoreInput = z.infer<typeof fraudScoreSchema>;
