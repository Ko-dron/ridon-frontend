"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapCanvas, type MapPoint } from "@/components/map/map-canvas";
import { DriverOnboardForm } from "@/components/driver/onboard-form";
import { RequestCard, type IncomingRequest } from "@/components/driver/request-card";
import { DriverTripPanel } from "@/components/driver/driver-trip-panel";
import { DriverInsights } from "@/components/driver/driver-insights";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { driversApi, type DriverProfile, type Earnings } from "@/lib/drivers";
import { ridesApi, type Ride } from "@/lib/rides";
import { getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";

type BidState = "idle" | "bidding" | "placed";

export default function DriverDashboard() {
  const { ready } = useSession("driver");
  const [profile, setProfile] = useState<DriverProfile | null | undefined>(undefined);
  const [online, setOnline] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [bidStates, setBidStates] = useState<Record<string, BidState>>({});
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [myLoc, setMyLoc] = useState<MapPoint | null>(null);
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [busy, setBusy] = useState(false);
  const activeRideRef = useRef<Ride | null>(null);

  activeRideRef.current = activeRide;

  const loadProfile = useCallback(async () => {
    const { profile } = await driversApi.me();
    setProfile(profile);
    setOnline(profile?.isOnline ?? false);
    if (profile) driversApi.earnings().then(setEarnings).catch(() => {});
  }, []);

  useEffect(() => {
    if (ready) void loadProfile();
  }, [ready, loadProfile]);

  // Socket + geolocation while online.
  useEffect(() => {
    if (!online) return;
    const socket = getSocket();

    const onRequest = (req: IncomingRequest) => {
      setRequests((prev) => (prev.some((r) => r.rideId === req.rideId) ? prev : [req, ...prev]));
    };
    const onStatus = async (payload: { rideId?: string; status?: string }) => {
      if (payload.status === "accepted" && payload.rideId) {
        try {
          const { ride } = await ridesApi.get(payload.rideId);
          setActiveRide(ride);
          setRequests([]);
        } catch {
          /* not ours */
        }
      }
    };
    socket.on("driver:new_request", onRequest);
    socket.on("ride:status_changed", onStatus);

    let watchId: number | undefined;
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setMyLoc(loc);
          driversApi.setLocation(loc).catch(() => {});
          const active = activeRideRef.current;
          if (active) socket.emit("driver:location_update", { rideId: active.id, ...loc });
        },
        undefined,
        { enableHighAccuracy: true, maximumAge: 5000 },
      );
    }

    return () => {
      socket.off("driver:new_request", onRequest);
      socket.off("ride:status_changed", onStatus);
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, [online]);

  async function toggleOnline() {
    setToggling(true);
    try {
      const next = !online;
      await driversApi.setStatus({ isOnline: next });
      setOnline(next);
      if (!next) setRequests([]);
    } catch {
      /* ignore */
    } finally {
      setToggling(false);
    }
  }

  async function placeBid(rideId: string, amount: number, etaMinutes: number) {
    setBidStates((s) => ({ ...s, [rideId]: "bidding" }));
    try {
      await ridesApi.placeBid(rideId, { amount, etaMinutes });
      setBidStates((s) => ({ ...s, [rideId]: "placed" }));
    } catch {
      setBidStates((s) => ({ ...s, [rideId]: "idle" }));
    }
  }

  async function startTrip() {
    if (!activeRide) return;
    setBusy(true);
    try {
      const { ride } = await ridesApi.start(activeRide.id);
      setActiveRide(ride);
    } finally {
      setBusy(false);
    }
  }

  async function completeTrip() {
    if (!activeRide) return;
    setBusy(true);
    try {
      const { ride } = await ridesApi.complete(activeRide.id);
      setActiveRide(ride);
      driversApi.earnings().then(setEarnings).catch(() => {});
      setTimeout(() => setActiveRide(null), 2500);
    } finally {
      setBusy(false);
    }
  }

  if (!ready || profile === undefined) {
    return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;
  }

  if (profile === null) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8">
        <DriverOnboardForm onDone={loadProfile} />
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh">
      <MapCanvas
        driver={myLoc}
        pickup={activeRide ? { lat: activeRide.pickupLat, lng: activeRide.pickupLng } : null}
        dropoff={activeRide ? { lat: activeRide.dropoffLat, lng: activeRide.dropoffLng } : null}
        className="fixed inset-0 h-dvh w-full"
      />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 p-0 sm:p-4">
        <div className="pointer-events-auto mx-auto max-h-[80dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-card border-t border-border bg-surface p-4 shadow-lift sm:rounded-card sm:border">
          {/* Status bar */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-semibold text-ink">
                {online ? "You're online" : "You're offline"}
              </p>
              {earnings && (
                <p className="text-sm text-muted">
                  Today: <span className="font-semibold text-ink">GHS {earnings.today.net.toFixed(2)}</span>{" "}
                  · {earnings.today.trips} trips
                </p>
              )}
            </div>
            <button
              onClick={toggleOnline}
              disabled={toggling}
              aria-pressed={online}
              className={cn(
                "relative h-8 w-14 rounded-pill transition-colors",
                online ? "bg-go" : "bg-border",
              )}
            >
              <span
                className={cn(
                  "absolute top-1 h-6 w-6 rounded-pill bg-white shadow-soft transition-all",
                  online ? "left-7" : "left-1",
                )}
              />
            </button>
          </div>

          {activeRide ? (
            <DriverTripPanel ride={activeRide} onStart={startTrip} onComplete={completeTrip} busy={busy} />
          ) : !online ? (
            <p className="rounded-card bg-surface-2 p-4 text-sm text-muted">
              Go online to receive ride requests near you.
            </p>
          ) : requests.length === 0 ? (
            <div className="rounded-card bg-surface-2 p-4">
              <div className="flex items-center gap-2 text-sm text-muted">
                <span className="h-2 w-2 animate-pulse rounded-pill bg-go" />
                Listening for nearby requests…
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {requests.map((r) => (
                <RequestCard
                  key={r.rideId}
                  request={r}
                  onBid={placeBid}
                  bidState={bidStates[r.rideId] ?? "idle"}
                />
              ))}
            </div>
          )}

          {!activeRide && (
            <>
              <DriverInsights earnings={earnings} />
              <Link
                href="/subscriptions"
                className="flex items-center justify-between rounded-card bg-surface-2 px-4 py-3 text-sm font-medium text-ink hover:bg-border/40"
              >
                <span>⭐ Subscription &amp; commission</span>
                <span className="text-muted">
                  {earnings ? `${Math.round(earnings.commissionRate * 100)}% →` : "→"}
                </span>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
