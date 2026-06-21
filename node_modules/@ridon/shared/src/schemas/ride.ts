import { z } from "zod";
import { VEHICLE_TYPES } from "../enums";
import { placeSchema } from "./geo";

export const transportTypeSchema = z.enum(VEHICLE_TYPES);

/** Money as a positive number with up to 2 decimals (GHS). */
const moneySchema = z
  .number()
  .positive()
  .max(1_000_000)
  .refine((n) => Number.isFinite(n) && Math.round(n * 100) === n * 100, {
    message: "Amount can have at most 2 decimal places",
  });

/** POST /rides/quote — estimate distance + fare before booking. */
export const rideQuoteSchema = z.object({
  pickup: placeSchema,
  dropoff: placeSchema,
  transportType: transportTypeSchema,
});
export type RideQuoteInput = z.infer<typeof rideQuoteSchema>;

export type RideQuote = {
  transportType: (typeof VEHICLE_TYPES)[number];
  distanceKm: number;
  durationMin: number;
  suggestedFare: number;
  surgeMultiplier: number;
  currency: string;
};

/** POST /rides — create a request. An optional offer starts inDrive-style bidding. */
export const createRideSchema = z.object({
  pickup: placeSchema,
  dropoff: placeSchema,
  transportType: transportTypeSchema,
  safetyMode: z.boolean().default(false),
  /** Passenger's opening fare offer; when present the ride enters `bidding`. */
  passengerOffer: moneySchema.optional(),
});
export type CreateRideInput = z.infer<typeof createRideSchema>;

/** POST /rides/:id/bids — driver places or updates a bid. */
export const placeBidSchema = z.object({
  amount: moneySchema,
  etaMinutes: z.number().int().min(1).max(120).optional(),
});
export type PlaceBidInput = z.infer<typeof placeBidSchema>;

/** POST /rides/:id/accept-bid — passenger accepts a specific bid. */
export const acceptBidSchema = z.object({
  bidId: z.string().uuid(),
});
export type AcceptBidInput = z.infer<typeof acceptBidSchema>;

export const cancelRideSchema = z.object({
  reason: z.string().trim().max(280).optional(),
});
export type CancelRideInput = z.infer<typeof cancelRideSchema>;

/** POST /rides/:id/rate. */
export const rateRideSchema = z.object({
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});
export type RateRideInput = z.infer<typeof rateRideSchema>;
