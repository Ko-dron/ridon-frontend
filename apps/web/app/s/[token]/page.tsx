"use client";

import { use, useEffect, useState } from "react";
import { MapCanvas } from "@/components/map/map-canvas";
import { ApiError } from "@/lib/api";
import { getSharedTrip, type SharedTrip } from "@/lib/safety";

const STATUS_LABEL: Record<string, string> = {
  accepted: "Driver on the way",
  arriving: "Driver arriving",
  in_progress: "On the trip",
  completed: "Trip complete",
  cancelled: "Trip cancelled",
};

export default function SharedTripPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [trip, setTrip] = useState<SharedTrip | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { ride } = await getSharedTrip(token);
        if (!cancelled) setTrip(ride);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "This link is unavailable");
      }
    }
    void load();
    // Refresh the live position while the page is open.
    const timer = setInterval(load, 15_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [token]);

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center bg-surface-2 p-6 text-center">
        <div>
          <p className="font-display text-lg font-semibold text-ink">Link unavailable</p>
          <p className="mt-1 text-sm text-muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return <div className="grid min-h-dvh place-items-center bg-surface-2 text-muted">Loading…</div>;
  }

  const vehicle = trip.vehicle
    ? [trip.vehicle.color, trip.vehicle.make, trip.vehicle.model].filter(Boolean).join(" ")
    : null;

  return (
    <div className="relative min-h-dvh bg-surface-2">
      <MapCanvas
        pickup={trip.pickup}
        dropoff={trip.dropoff}
        driver={trip.driverLocation}
        className="fixed inset-0 h-dvh w-full"
      />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 p-0 sm:p-4">
        <div className="pointer-events-auto mx-auto w-full max-w-lg rounded-t-card border-t border-border bg-surface p-4 shadow-lift sm:rounded-card sm:border">
          <div className="flex items-center justify-between">
            <p className="font-display text-lg font-semibold text-ink">
              {STATUS_LABEL[trip.status] ?? "Live trip"}
            </p>
            <span className="rounded-pill bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              🛡️ Shared with you
            </span>
          </div>

          {trip.driver && (
            <div className="mt-3 flex items-center gap-3 rounded-card border border-border bg-surface-2 p-3">
              <span className="grid h-11 w-11 place-items-center rounded-pill bg-brand/10 text-lg font-semibold text-brand">
                {trip.driver.name.charAt(0)}
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{trip.driver.name}</p>
                {vehicle && (
                  <p className="text-xs text-muted">
                    {vehicle}
                    {trip.vehicle?.plateNumber ? ` · ${trip.vehicle.plateNumber}` : ""}
                  </p>
                )}
              </div>
            </div>
          )}

          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex gap-2">
              <dt className="shrink-0 text-muted">From</dt>
              <dd className="text-right text-ink">{trip.pickup.address}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="shrink-0 text-muted">To</dt>
              <dd className="text-right text-ink">{trip.dropoff.address}</dd>
            </div>
          </dl>

          <p className="mt-3 text-center text-xs text-muted">
            Live location shared via Ridon — updates automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
