"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface IncomingRequest {
  rideId: string;
  transportType: string;
  pickup: { lat: number; lng: number; address: string };
  dropoff: { lat: number; lng: number; address: string };
  distanceKm: number;
  suggestedFare: number;
  passengerOffer: number | null;
  safetyMode: boolean;
  etaToPickupKm: number;
}

export function RequestCard({
  request,
  onBid,
  bidState,
}: {
  request: IncomingRequest;
  onBid: (rideId: string, amount: number, etaMinutes: number) => void;
  bidState: "idle" | "bidding" | "placed";
}) {
  const [amount, setAmount] = useState(
    String(request.passengerOffer ?? request.suggestedFare),
  );
  const [eta, setEta] = useState(String(Math.max(2, Math.round(request.etaToPickupKm * 2.5))));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-card border border-border bg-surface p-3 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">
          {request.distanceKm.toFixed(1)} km trip · {request.etaToPickupKm.toFixed(1)} km away
        </span>
        {request.safetyMode && (
          <span className="rounded-pill bg-go/10 px-2 py-0.5 text-xs font-semibold text-go">🛡️ Safety</span>
        )}
      </div>

      <div className="mt-2 space-y-1 text-sm">
        <p className="flex items-center gap-2 text-ink">
          <span className="h-2 w-2 rounded-pill bg-brand" /> {request.pickup.address}
        </p>
        <p className="flex items-center gap-2 text-ink">
          <span className="h-2 w-2 rounded-pill bg-go" /> {request.dropoff.address}
        </p>
      </div>

      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-muted">
          Suggested <span className="font-semibold text-ink">GHS {request.suggestedFare.toFixed(2)}</span>
        </span>
        {request.passengerOffer != null && (
          <span className="font-semibold text-accent">Rider offers GHS {request.passengerOffer.toFixed(2)}</span>
        )}
      </div>

      {bidState === "placed" ? (
        <p className="mt-3 rounded-control bg-go/10 px-3 py-2 text-center text-sm font-medium text-go">
          Bid placed — waiting for the rider
        </p>
      ) : (
        <div className="mt-3 flex items-end gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted">Your fare (GHS)</span>
            <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="w-20">
            <span className="mb-1 block text-xs text-muted">ETA min</span>
            <Input inputMode="numeric" value={eta} onChange={(e) => setEta(e.target.value)} />
          </label>
          <Button
            disabled={bidState === "bidding" || !amount}
            onClick={() => onBid(request.rideId, Number(amount), Number(eta) || 5)}
          >
            {bidState === "bidding" ? "…" : "Bid"}
          </Button>
        </div>
      )}
    </motion.div>
  );
}
