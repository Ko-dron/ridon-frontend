"use client";

import type { VehicleType } from "@ridon/shared";
import { cn } from "@/lib/utils";

interface Option {
  type: VehicleType;
  label: string;
  icon: string;
  hint: string;
}

const OPTIONS: Option[] = [
  { type: "car_economy", label: "Economy", icon: "🚗", hint: "Affordable" },
  { type: "car_comfort", label: "Comfort", icon: "🚙", hint: "More room" },
  { type: "car_premium", label: "Premium", icon: "🚘", hint: "Top rated" },
  { type: "motorcycle", label: "Okada", icon: "🏍️", hint: "Beat traffic" },
  { type: "ebike", label: "E-bike", icon: "🚲", hint: "Eco" },
  { type: "scooter", label: "Scooter", icon: "🛵", hint: "Nimble" },
];

export function TransportSelector({
  value,
  onChange,
}: {
  value: VehicleType;
  onChange: (t: VehicleType) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Transport type">
      {OPTIONS.map((o) => {
        const active = o.type === value;
        return (
          <button
            key={o.type}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.type)}
            className={cn(
              "flex min-w-[84px] flex-col items-center gap-0.5 rounded-card border px-3 py-2.5 transition-all",
              active
                ? "border-brand bg-brand/5 shadow-soft"
                : "border-border bg-surface hover:border-brand/40",
            )}
          >
            <span className="text-2xl leading-none">{o.icon}</span>
            <span className="text-xs font-semibold text-ink">{o.label}</span>
            <span className="text-[10px] text-muted">{o.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
