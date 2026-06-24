"use client";

import type { Ride } from "@/lib/rides";
import { Button } from "@/components/ui/button";

export function DriverTripPanel({
  ride,
  onStart,
  onComplete,
  busy,
}: {
  ride: Ride;
  onStart: () => void;
  onComplete: () => void;
  busy: boolean;
}) {
  const fare = ride.finalFare ?? ride.suggestedFare;

  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-soft">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-ink">Current trip</h2>
        {fare && (
          <span className="font-display text-lg font-semibold text-go">
            {ride.currency} {Number(fare).toFixed(2)}
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1 text-sm">
        <p className="flex items-center gap-2 text-ink">
          <span className="h-2 w-2 rounded-pill bg-brand" /> {ride.pickupAddress}
        </p>
        <p className="flex items-center gap-2 text-ink">
          <span className="h-2 w-2 rounded-pill bg-go" /> {ride.dropoffAddress}
        </p>
      </div>

      <div className="mt-4">
        {ride.status === "accepted" || ride.status === "arriving" ? (
          <Button className="w-full" onClick={onStart} disabled={busy}>
            {busy ? "…" : "Start trip"}
          </Button>
        ) : ride.status === "in_progress" ? (
          <Button className="w-full" variant="primary" onClick={onComplete} disabled={busy}>
            {busy ? "…" : "Complete trip"}
          </Button>
        ) : (
          <p className="text-center text-sm font-medium text-go">Trip complete 🎉</p>
        )}
      </div>
    </div>
  );
}
