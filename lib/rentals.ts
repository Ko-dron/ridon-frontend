import type { RentalVehicleType, UnlockRentalInput } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface NearbyVehicle {
  id: string;
  type: RentalVehicleType;
  code: string;
  lat: number;
  lng: number;
  batteryLevel: number | null;
  pricePerMinute: number;
  distanceKm: number;
}

export interface Rental {
  id: string;
  vehicleId: string;
  status: "active" | "completed" | "cancelled";
  startedAt: string;
  endedAt: string | null;
  minutes: number | null;
  ratePerMinute: string;
  cost: string | null;
  vehicle?: { type: RentalVehicleType; code: string };
}

export interface UnlockResult {
  rental: Rental;
  vehicle: { id: string; type: RentalVehicleType; code: string };
}

export interface EndResult {
  rental: Rental;
  minutes: number;
  cost: number;
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

const body = (v: unknown) => JSON.stringify(v);

export const rentalsApi = {
  nearby: (lat: number, lng: number, radiusKm = 3) => {
    const qs = new URLSearchParams({ lat: String(lat), lng: String(lng), radiusKm: String(radiusKm) });
    return authed<{ vehicles: NearbyVehicle[] }>(`/rentals/vehicles?${qs}`);
  },

  unlock: (input: UnlockRentalInput) =>
    authed<UnlockResult>("/rentals/unlock", { method: "POST", body: body(input) }),

  list: () => authed<{ rentals: Rental[] }>("/rentals"),

  end: (id: string, lat?: number, lng?: number) =>
    authed<EndResult>(`/rentals/${id}/end`, { method: "POST", body: body({ lat, lng }) }),
};
