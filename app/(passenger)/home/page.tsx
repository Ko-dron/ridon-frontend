"use client";

import { useEffect, useState } from "react";
import { MapCanvas, type MapPoint } from "@/components/map/map-canvas";
import { BookingSheet } from "@/components/ride/booking-sheet";
import { useSession } from "@/lib/session";
import { placeById } from "@/lib/places";
import { driversApi } from "@/lib/drivers";

export default function PassengerHome() {
  const { ready } = useSession("passenger");
  const [pickupId, setPickupId] = useState("");
  const [dropoffId, setDropoffId] = useState("");
  const [userLoc, setUserLoc] = useState<MapPoint | null>(null);
  const [nearby, setNearby] = useState<MapPoint[]>([]);

  const pickup = placeById(pickupId) ?? null;
  const dropoff = placeById(dropoffId) ?? null;

  // Track the rider's own position for the map "you" marker.
  useEffect(() => {
    if (!ready || typeof navigator === "undefined" || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (pos) => setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserLoc(null),
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [ready]);

  // Poll nearby online drivers around the rider (or the chosen pickup).
  useEffect(() => {
    if (!ready) return;
    const origin = userLoc ?? pickup;
    if (!origin) return;
    let active = true;
    const load = () =>
      driversApi
        .nearby(origin.lat, origin.lng, 6)
        .then((r) => {
          if (active) setNearby(r.drivers.map((d) => ({ lat: d.lat, lng: d.lng })));
        })
        .catch(() => {});
    void load();
    const t = setInterval(load, 12_000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [ready, userLoc, pickup]);

  if (!ready) {
    return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;
  }

  return (
    <div className="relative min-h-dvh">
      <MapCanvas
        user={userLoc}
        pickup={pickup}
        dropoff={dropoff}
        nearbyDrivers={nearby}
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
