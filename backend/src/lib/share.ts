import { corsOrigins } from "../env.js";
import { signShareToken } from "./jwt.js";

/**
 * Builds the public, read-only trip-share link (spec §9). The web app renders
 * the page at `/s/:token`; the token is a short-lived signed share token.
 */
export function buildShareUrl(rideId: string): string {
  const base = corsOrigins[0] ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/s/${signShareToken(rideId)}`;
}
