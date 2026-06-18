import { z } from "zod";

/** Micromobility vehicle classes available for self-service rental (spec §13). */
export const RENTAL_VEHICLE_TYPES = ["bike", "scooter", "ebike"] as const;
export type RentalVehicleType = (typeof RENTAL_VEHICLE_TYPES)[number];

/** GET /rentals/vehicles — find nearby available vehicles. */
export const nearbyRentalsSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(20).default(2),
});
export type NearbyRentalsInput = z.infer<typeof nearbyRentalsSchema>;

/** POST /rentals/unlock — scan a QR code to start a ride. */
export const unlockRentalSchema = z.object({
  code: z.string().trim().min(3).max(20),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type UnlockRentalInput = z.infer<typeof unlockRentalSchema>;

/** POST /rentals/:id/end — lock the vehicle and settle the fare. */
export const endRentalSchema = z.object({
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type EndRentalInput = z.infer<typeof endRentalSchema>;
