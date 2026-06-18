import { z } from "zod";
import { latLngSchema } from "./common";

/** A named place: coordinates + a human-readable address. */
export const placeSchema = latLngSchema.extend({
  address: z.string().trim().min(1).max(500),
});
export type Place = z.infer<typeof placeSchema>;
