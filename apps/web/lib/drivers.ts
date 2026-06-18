import type {
  DriverLocationInput,
  DriverOnboardInput,
  DriverStatusInput,
  VehicleType,
} from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface DriverProfile {
  userId: string;
  licenseNumber: string | null;
  isFemaleSafetyDriver: boolean;
  rating: string;
  totalTrips: number;
  isOnline: boolean;
  currentLat: number | null;
  currentLng: number | null;
}

export interface Earnings {
  currency: string;
  commissionRate: number;
  today: { trips: number; gross: number; net: number };
  week: { trips: number; gross: number; net: number };
}

export interface NearbyDriver {
  driverId: string;
  lat: number;
  lng: number;
  vehicleType: string;
  rating: number;
  distanceKm: number;
}

export interface HeatmapPoint {
  name: string;
  lat: number;
  lng: number;
  weight: number;
}

export interface Forecast {
  date: string;
  hours: { hour: number; demand: number }[];
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

const body = (v: unknown) => JSON.stringify(v);

export const driversApi = {
  me: () => authed<{ profile: DriverProfile | null }>("/drivers/me"),

  /** Nearby online drivers for the live map (any authenticated user). */
  nearby: (lat: number, lng: number, radiusKm = 5) => {
    const qs = new URLSearchParams({ lat: String(lat), lng: String(lng), radiusKm: String(radiusKm) });
    return authed<{ drivers: NearbyDriver[] }>(`/drivers/nearby?${qs}`);
  },

  onboard: (input: DriverOnboardInput) =>
    authed<{ profile: DriverProfile; vehicle: { type: VehicleType } }>("/drivers/onboard", {
      method: "POST",
      body: body(input),
    }),

  setStatus: (input: DriverStatusInput) =>
    authed<{ profile: DriverProfile }>("/drivers/status", { method: "PATCH", body: body(input) }),

  setLocation: (input: DriverLocationInput) =>
    authed<{ profile: DriverProfile }>("/drivers/location", { method: "PATCH", body: body(input) }),

  earnings: () => authed<Earnings>("/drivers/earnings"),

  heatmap: () => authed<{ generatedAt: string; points: HeatmapPoint[] }>("/drivers/heatmap"),

  forecast: () => authed<Forecast>("/drivers/forecast"),
};
