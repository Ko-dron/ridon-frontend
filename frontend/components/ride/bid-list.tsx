"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { RideBid } from "@/lib/rides";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Sort = "cheapest" | "fastest";

export function BidList({
  bids,
  currency,
  onAccept,
  accepting,
}: {
  bids: RideBid[];
  currency: string;
  onAccept: (bidId: string) => void;
  accepting: string | null;
}) {
  const [sort, setSort] = useState<Sort>("cheapest");

  const sorted = [...bids].sort((a, b) =>
    sort === "cheapest"
      ? Number(a.amount) - Number(b.amount)
      : (a.etaMinutes ?? 999) - (b.etaMinutes ?? 999),
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-ink">
          {bids.length === 0 ? "Waiting for offers…" : `${bids.length} driver offer${bids.length > 1 ? "s" : ""}`}
        </h2>
        <div className="flex gap-1 rounded-pill bg-surface-2 p-0.5 text-xs">
          {(["cheapest", "fastest"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSort(s)}
              className={cn(
                "rounded-pill px-3 py-1 font-medium capitalize transition-colors",
                sort === s ? "bg-surface text-ink shadow-soft" : "text-muted",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {bids.length === 0 && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
          ))}
        </div>
      )}

      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {sorted.map((bid, i) => (
            <motion.div
              key={bid.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-3 shadow-soft"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-pill bg-brand/10 font-semibold text-brand">
                  {(bid.driver?.fullName ?? "D").charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{bid.driver?.fullName ?? "Driver"}</p>
                  <p className="text-xs text-muted">
                    {bid.etaMinutes ? `${bid.etaMinutes} min away` : "ETA pending"}
                    {i === 0 && sort === "cheapest" && " · Cheapest"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-semibold text-ink">
                  {currency} {Number(bid.amount).toFixed(2)}
                </span>
                <Button size="sm" onClick={() => onAccept(bid.id)} disabled={!!accepting}>
                  {accepting === bid.id ? "…" : "Accept"}
                </Button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
