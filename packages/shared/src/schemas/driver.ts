import { z } from "zod";
import { VEHICLE_TYPES } from "../enums";
import { latLngSchema } from "./common";

/** POST /drivers/onboard — license + vehicle in one step. */
export const driverOnboardSchema = z.object({
  licenseNumber: z.string().trim().min(3).max(60),
  isFemaleSafetyDriver: z.boolean().default(false),
  vehicle: z.object({
    type: z.enum(VEHICLE_TYPES),
    make: z.string().trim().max(60).optional(),
    model: z.string().trim().max(60).optional(),
    color: z.string().trim().max(30).optional(),
    plateNumber: z.string().trim().min(2).max(20),
    capacity: z.number().int().min(1).max(60).default(4),
  }),
});
export type DriverOnboardInput = z.infer<typeof driverOnboardSchema>;

/** PATCH /drivers/status — go online/offline. */
export const driverStatusSchema = z.object({
  isOnline: z.boolean(),
  headingTo: z.string().trim().max(120).optional(),
});
export type DriverStatusInput = z.infer<typeof driverStatusSchema>;

/** PATCH /drivers/location — periodic ping (also pushed over WS). */
export const driverLocationSchema = latLngSchema;
export type DriverLocationInput = z.infer<typeof driverLocationSchema>;
