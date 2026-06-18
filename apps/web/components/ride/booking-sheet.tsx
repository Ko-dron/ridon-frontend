"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { RideQuote, VehicleType } from "@ridon/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { ridesApi } from "@/lib/rides";
import { placeById, type NamedPlace } from "@/lib/places";
import { PlaceSelect } from "./place-select";
import { TransportSelector } from "./transport-selector";

interface Props {
  pickupId: string;
  dropoffId: string;
  onPickupChange: (id: string) => void;
  onDropoffChange: (id: string) => void;
}

export function BookingSheet({ pickupId, dropoffId, onPickupChange, onDropoffChange }: Props) {
  const router = useRouter();
  const [transportType, setTransportType] = useState<VehicleType>("car_economy");
  const [safetyMode, setSafetyMode] = useState(false);
  const [setOwnFare, setSetOwnFare] = useState(false);
  const [offer, setOffer] = useState("");
  const [quote, setQuote] = useState<RideQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);

  const pickup = placeById(pickupId) as NamedPlace | undefined;
  const dropoff = placeById(dropoffId) as NamedPlace | undefined;
  const ready = !!pickup && !!dropoff;

  // Live fare quote whenever the route or vehicle changes (spec §8).
  useEffect(() => {
    if (!pickup || !dropoff) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    setError(null);
    ridesApi
      .quote({
        pickup: { lat: pickup.lat, lng: pickup.lng, address: pickup.address },
        dropoff: { lat: dropoff.lat, lng: dropoff.lng, address: dropoff.address },
        transportType,
      })
      .then((q) => {
        if (!cancelled) setQuote(q);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : "Could not fetch a quote");
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pickup, dropoff, transportType]);

  async function book() {
    if (!pickup || !dropoff) return;
    setBooking(true);
    setError(null);
    try {
      const offerNum = setOwnFare && offer ? Number(offer) : undefined;
      const { ride } = await ridesApi.create({
        pickup: { lat: pickup.lat, lng: pickup.lng, address: pickup.address },
        dropoff: { lat: dropoff.lat, lng: dropoff.lng, address: dropoff.address },
        transportType,
        safetyMode,
        ...(offerNum ? { passengerOffer: offerNum } : {}),
      });
      router.push(`/ride/${ride.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not request your ride");
      setBooking(false);
    }
  }

  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-t-card border-t border-border bg-surface p-4 shadow-lift sm:rounded-card sm:border"
    >
      <div className="mx-auto mb-3 h-1 w-10 rounded-pill bg-border sm:hidden" aria-hidden />
      <h2 className="font-display text-lg font-semibold text-ink">Where to?</h2>

      <div className="mt-3 space-y-2">
        <PlaceSelect id="pickup" value={pickupId} onChange={onPickupChange} dotClass="bg-brand" />
        <PlaceSelect id="dropoff" value={dropoffId} onChange={onDropoffChange} dotClass="bg-go" />
      </div>

      <div className="mt-4">
        <TransportSelector value={transportType} onChange={setTransportType} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={safetyMode}
            onChange={(e) => setSafetyMode(e.target.checked)}
            className="h-4 w-4 accent-brand"
          />
          <span>Women&apos;s Safety Mode</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={setOwnFare}
            onChange={(e) => setSetOwnFare(e.target.checked)}
            className="h-4 w-4 accent-brand"
          />
          <span>Set your fare</span>
        </label>
      </div>

      {/* Fare panel */}
      <div className="mt-4 rounded-card bg-surface-2 p-3">
        {!ready ? (
          <p className="text-sm text-muted">Pick a start and destination to see your fare.</p>
        ) : quoting ? (
          <div className="h-5 w-32 animate-pulse rounded-pill bg-border" />
        ) : quote ? (
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-xs text-muted">Suggested fare</span>
              <p className="font-display text-2xl font-semibold text-ink">
                {quote.currency} {quote.suggestedFare.toFixed(2)}
              </p>
            </div>
            <div className="text-right text-xs text-muted">
              <p>{quote.distanceKm.toFixed(1)} km</p>
              <p>~{Math.round(quote.durationMin)} min</p>
              {quote.surgeMultiplier > 1 && (
                <p className="font-semibold text-accent">{quote.surgeMultiplier}× surge</p>
              )}
            </div>
          </div>
        ) : null}

        {ready && setOwnFare && (
          <div className="mt-3">
            <Input
              inputMode="decimal"
              placeholder={quote ? `Your offer (e.g. ${quote.suggestedFare.toFixed(0)})` : "Your offer"}
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              aria-label="Your fare offer"
            />
            <p className="mt-1 text-xs text-muted">
              Drivers nearby bid on your offer — accept the one you like.
            </p>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <Button className="mt-4 w-full" size="lg" disabled={!ready || booking} onClick={book}>
        {booking
          ? "Requesting…"
          : setOwnFare
            ? "Request & collect bids"
            : "Request ride"}
      </Button>

      <div className="mt-3 flex items-center justify-center gap-4 text-sm font-medium text-brand">
        <Link href="/deliveries" className="hover:underline">
          📦 Send a package
        </Link>
        <Link href="/journey" className="hover:underline">
          🧭 Plan a journey
        </Link>
        <Link href="/rentals" className="hover:underline">
          🛴 Rent a bike
        </Link>
        <Link href="/organizations" className="hover:underline">
          🏢 Business
        </Link>
      </div>
    </motion.div>
  );
}
