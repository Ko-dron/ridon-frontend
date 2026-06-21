import type { SosInput, VehicleType } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface SosResult {
  event: { id: string; type: string; createdAt: string };
  shareUrl?: string;
  notified: number;
}

/** Public, read-only trip snapshot behind a share token (no auth). */
export interface SharedTrip {
  status: string;
  transportType: VehicleType;
  pickup: { lat: number; lng: number; address: string };
  dropoff: { lat: number; lng: number; address: string };
  driver: { name: string; photoUrl: string | null } | null;
  vehicle: {
    make: string | null;
    model: string | null;
    color: string | null;
    plateNumber: string;
  } | null;
  driverLocation: { lat: number; lng: number; at: string | null } | null;
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

export const safetyApi = {
  sos: (input: SosInput) =>
    authed<SosResult>("/safety/sos", { method: "POST", body: JSON.stringify(input) }),
};

/** Resolve a share token to a read-only trip — no auth header. */
export const getSharedTrip = (token: string) =>
  apiFetch<{ ride: SharedTrip }>(`/rides/share/${token}`);
