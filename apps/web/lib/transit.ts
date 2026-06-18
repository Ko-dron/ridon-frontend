import type { JourneyOption, JourneyQuery } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface BusStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  sequence: number;
}

export interface BusRoute {
  id: string;
  code: string;
  name: string;
  fare: string;
  color: string | null;
  stops?: BusStop[];
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

export const transitApi = {
  routes: () => authed<{ routes: BusRoute[] }>("/transit/routes"),

  journey: (q: JourneyQuery) => {
    const qs = new URLSearchParams({
      fromLat: String(q.fromLat),
      fromLng: String(q.fromLng),
      toLat: String(q.toLat),
      toLng: String(q.toLng),
    });
    return authed<{ options: JourneyOption[] }>(`/transit/journey?${qs}`);
  },
};
