import { z } from "zod";

/** GET /transit/journey — plan a multi-modal trip between two points. */
export const journeyQuerySchema = z.object({
  fromLat: z.coerce.number().min(-90).max(90),
  fromLng: z.coerce.number().min(-180).max(180),
  toLat: z.coerce.number().min(-90).max(90),
  toLng: z.coerce.number().min(-180).max(180),
});
export type JourneyQuery = z.infer<typeof journeyQuerySchema>;

export const JOURNEY_MODES = ["ride", "rental", "bus"] as const;
export type JourneyMode = (typeof JOURNEY_MODES)[number];

export interface JourneyLeg {
  mode: "walk" | JourneyMode;
  description: string;
  distanceKm: number;
  durationMin: number;
}

export interface JourneyOption {
  mode: JourneyMode;
  summary: string;
  costGhs: number;
  durationMin: number;
  legs: JourneyLeg[];
}
