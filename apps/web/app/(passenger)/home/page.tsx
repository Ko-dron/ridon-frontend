"use client";

import { useState } from "react";
import { MapCanvas } from "@/components/map/map-canvas";
import { BookingSheet } from "@/components/ride/booking-sheet";
import { useSession } from "@/lib/session";
import { placeById } from "@/lib/places";

export default function PassengerHome() {
  const { ready } = useSession("passenger");
  const [pickupId, setPickupId] = useState("");
  const [dropoffId, setDropoffId] = useState("");

  const pickup = placeById(pickupId) ?? null;
  const dropoff = placeById(dropoffId) ?? null;

  if (!ready) {
    return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;
  }

  return (
    <div className="relative min-h-dvh">
      {/* Map fills the screen; booking sheet floats over it (spec §5). */}
      <MapCanvas
        pickup={pickup}
        dropoff={dropoff}
        className="fixed inset-0 h-dvh w-full"
      />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 p-0 sm:p-4">
        <div className="pointer-events-auto mx-auto w-full max-w-lg">
          <BookingSheet
            pickupId={pickupId}
            dropoffId={dropoffId}
            onPickupChange={setPickupId}
            onDropoffChange={setDropoffId}
          />
        </div>
      </div>
    </div>
  );
}
