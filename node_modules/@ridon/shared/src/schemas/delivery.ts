import { z } from "zod";
import { placeSchema } from "./geo";

/** Parcel/grocery categories couriers can carry (spec §8). */
export const DELIVERY_CATEGORIES = [
  "parcel",
  "grocery",
  "food",
  "medicine",
  "documents",
  "electronics",
] as const;
export type DeliveryCategory = (typeof DELIVERY_CATEGORIES)[number];

/** POST /deliveries — sender books a courier. */
export const createDeliverySchema = z.object({
  category: z.enum(DELIVERY_CATEGORIES),
  pickup: placeSchema,
  dropoff: placeSchema,
  receiverName: z.string().trim().min(1).max(120).optional(),
  receiverPhone: z.string().trim().min(7).max(20).optional(),
  note: z.string().trim().max(280).optional(),
});
export type CreateDeliveryInput = z.infer<typeof createDeliverySchema>;

/** POST /deliveries/:id/confirm — courier enters the receiver's code. */
export const confirmDeliverySchema = z.object({
  code: z.string().trim().length(6),
});
export type ConfirmDeliveryInput = z.infer<typeof confirmDeliverySchema>;

/** POST /deliveries/:id/status — courier advances the delivery. */
export const DELIVERY_DRIVER_STATUSES = ["picked_up", "in_transit"] as const;
export const deliveryStatusUpdateSchema = z.object({
  status: z.enum(DELIVERY_DRIVER_STATUSES),
});
export type DeliveryStatusUpdateInput = z.infer<typeof deliveryStatusUpdateSchema>;
