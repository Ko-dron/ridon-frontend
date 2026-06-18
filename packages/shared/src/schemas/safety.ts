import { z } from "zod";

export const SAFETY_EVENT_TYPES = ["sos", "route_deviation", "unexpected_stop"] as const;
export type SafetyEventType = (typeof SAFETY_EVENT_TYPES)[number];

/** POST /safety/sos — passenger or driver raises an emergency. */
export const sosSchema = z.object({
  rideId: z.string().uuid().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  note: z.string().trim().max(280).optional(),
});
export type SosInput = z.infer<typeof sosSchema>;

/** POST /safety/events — log a safety signal (deviation, unexpected stop…). */
export const safetyEventSchema = z.object({
  rideId: z.string().uuid().optional(),
  type: z.enum(SAFETY_EVENT_TYPES),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type SafetyEventInput = z.infer<typeof safetyEventSchema>;
