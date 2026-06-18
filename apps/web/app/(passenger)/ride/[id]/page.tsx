"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { MapCanvas, type MapPoint } from "@/components/map/map-canvas";
import { BidList } from "@/components/ride/bid-list";
import { TripPanel } from "@/components/ride/trip-panel";
import { RateForm } from "@/components/ride/rate-form";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { ridesApi, type Ride } from "@/lib/rides";
import { getSocket } from "@/lib/socket";

const BIDDING = new Set(["requested", "bidding"]);
const ACTIVE = new Set(["accepted", "arriving", "in_progress"]);

export default function RidePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ready } = useSession();
  const [ride, setRide] = useState<Ride | null>(null);
  const [driverLoc, setDriverLoc] = useState<MapPoint | null>(null);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [rated, setRated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const { ride } = await ridesApi.get(id);
      setRide(ride);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load ride");
    }
  }, [id]);

  useEffect(() => {
    if (!ready || loaded.current) return;
    loaded.current = true;
    void refresh();

    const socket = getSocket();
    socket.emit("ride:join", id);
    const onBid = () => void refresh();
    const onStatus = () => void refresh();
    const onLoc = (p: { lat: number; lng: number }) => setDriverLoc({ lat: p.lat, lng: p.lng });
    socket.on("ride:bid_received", onBid);
    socket.on("ride:status_changed", onStatus);
    socket.on("ride:driver_location", onLoc);

    return () => {
      socket.emit("ride:leave", id);
      socket.off("ride:bid_received", onBid);
      socket.off("ride:status_changed", onStatus);
      socket.off("ride:driver_location", onLoc);
    };
  }, [ready, id, refresh]);

  async function accept(bidId: string) {
    setAccepting(bidId);
    try {
      await ridesApi.acceptBid(id, { bidId });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not accept this offer");
    } finally {
      setAccepting(null);
    }
  }

  async function cancel() {
    if (!confirm("Cancel this ride?")) return;
    try {
      await ridesApi.cancel(id);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not cancel");
    }
  }

  if (!ready || !ride) {
    return <div className="grid min-h-dvh place-items-center text-muted">Loading ride…</div>;
  }

  const pickup: MapPoint = { lat: ride.pickupLat, lng: ride.pickupLng };
  const dropoff: MapPoint = { lat: ride.dropoffLat, lng: ride.dropoffLng };
  const terminal = ride.status === "cancelled" || ride.status === "no_drivers";

  return (
    <div className="relative min-h-dvh">
      <MapCanvas
        pickup={pickup}
        dropoff={dropoff}
        driver={ACTIVE.has(ride.status) ? driverLoc : null}
        className="fixed inset-0 h-dvh w-full"
      />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 p-0 sm:p-4">
        <div className="pointer-events-auto mx-auto w-full max-w-lg rounded-t-card border-t border-border bg-surface p-4 shadow-lift sm:rounded-card sm:border">
          {error && (
            <p role="alert" className="mb-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          {BIDDING.has(ride.status) && (
            <>
              <BidList
                bids={ride.bids ?? []}
                currency={ride.currency}
                onAccept={accept}
                accepting={accepting}
              />
              <Button variant="ghost" className="mt-3 w-full text-danger" onClick={cancel}>
                Cancel request
              </Button>
            </>
          )}

          {ACTIVE.has(ride.status) && <TripPanel ride={ride} onCancel={cancel} />}

          {ride.status === "completed" &&
            (rated ? (
              <Done message="Thanks for riding with Ridon!" />
            ) : (
              <RateForm rideId={id} onDone={() => setRated(true)} />
            ))}

          {terminal && (
            <Done
              message={
                ride.status === "no_drivers"
                  ? "No drivers were available. Please try again shortly."
                  : "This ride was cancelled."
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Done({ message }: { message: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-lg font-semibold text-ink">{message}</p>
      <Link href="/home" className="mt-3 inline-block">
        <Button>Book another ride</Button>
      </Link>
    </div>
  );
}
