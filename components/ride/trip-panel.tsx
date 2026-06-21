"use client";

import { useState } from "react";
import type { RideStatus } from "@ridon/shared";
import { ridesApi, type Ride } from "@/lib/rides";
import { safetyApi } from "@/lib/safety";
import { Button } from "@/components/ui/button";

const STATUS_LABEL: Record<RideStatus, string> = {
  requested: "Finding you a driver…",
  bidding: "Collecting driver offers…",
  accepted: "Driver assigned — on the way",
  arriving: "Your driver is arriving",
  in_progress: "On the trip",
  completed: "Trip complete",
  cancelled: "Trip cancelled",
  no_drivers: "No drivers available",
};

export function TripPanel({ ride, onCancel }: { ride: Ride; onCancel: () => void }) {
  const [sosOpen, setSosOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sosMsg, setSosMsg] = useState<string | null>(null);
  const fare = ride.finalFare ?? ride.suggestedFare;
  const canCancel = !["completed", "cancelled"].includes(ride.status);

  /** Mint a public, read-only share link and hand it off (Web Share or clipboard). */
  async function share() {
    try {
      const { url } = await ridesApi.share(ride.id);
      if (navigator.share) await navigator.share({ title: "My Ridon trip", url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* user dismissed or offline */
    }
  }

  async function raiseSos() {
    setSosMsg("Sending…");
    try {
      const res = await safetyApi.sos({ rideId: ride.id });
      setSosMsg(
        res.notified > 0
          ? `Alert sent to ${res.notified} trusted contact${res.notified > 1 ? "s" : ""} with your live trip.`
          : "Alert logged. Add trusted contacts to auto-notify them.",
      );
    } catch {
      setSosMsg("Could not send the alert — call 191 directly.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-display text-lg font-semibold text-ink">{STATUS_LABEL[ride.status]}</p>
          {fare && (
            <p className="text-sm text-muted">
              Fare {ride.currency} {Number(fare).toFixed(2)}
            </p>
          )}
        </div>
        {ride.safetyMode && (
          <span className="rounded-pill bg-go/10 px-3 py-1 text-xs font-semibold text-go">
            🛡️ Safety Mode
          </span>
        )}
      </div>

      {ride.driver && (
        <div className="flex items-center gap-3 rounded-card border border-border bg-surface p-3">
          <span className="grid h-12 w-12 place-items-center rounded-pill bg-brand/10 text-lg font-semibold text-brand">
            {ride.driver.fullName.charAt(0)}
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-ink">{ride.driver.fullName}</p>
            {ride.vehicle && (
              <p className="text-xs text-muted">
                {[ride.vehicle.color, ride.vehicle.make, ride.vehicle.model].filter(Boolean).join(" ")}
                {" · "}
                <span className="font-medium text-ink">{ride.vehicle.plateNumber}</span>
              </p>
            )}
          </div>
          <a href={`tel:${ride.driver.phone}`}>
            <Button variant="secondary" size="sm">
              Call
            </Button>
          </a>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <Button variant="secondary" size="sm" onClick={share}>
          {copied ? "Copied!" : "Share trip"}
        </Button>
        <Button variant="danger" size="sm" onClick={() => setSosOpen(true)}>
          SOS
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={!canCancel}
          className="text-danger"
        >
          Cancel
        </Button>
      </div>

      {sosOpen && (
        <div className="rounded-card border border-danger/30 bg-danger/5 p-3">
          <p className="text-sm font-semibold text-danger">Emergency</p>
          <p className="mt-1 text-xs text-muted">
            Call Ghana emergency services on <a className="font-semibold text-danger" href="tel:191">191</a>, or
            share your live trip with a trusted contact.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href="tel:191">
              <Button variant="danger" size="sm">
                Call 191
              </Button>
            </a>
            <Button variant="secondary" size="sm" onClick={raiseSos}>
              Alert my contacts
            </Button>
            <Button variant="secondary" size="sm" onClick={share}>
              Share location
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSosOpen(false)}>
              Close
            </Button>
          </div>
          {sosMsg && <p className="mt-2 text-xs font-medium text-danger">{sosMsg}</p>}
        </div>
      )}
    </div>
  );
}
