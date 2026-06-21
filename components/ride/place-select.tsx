"use client";

import { PLACES } from "@/lib/places";
import { cn } from "@/lib/utils";

const CITIES = ["Kumasi", "Accra"] as const;

export function PlaceSelect({
  id,
  value,
  onChange,
  dotClass,
}: {
  id: string;
  value: string;
  onChange: (id: string) => void;
  dotClass: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-border bg-surface px-3">
      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-pill", dotClass)} aria-hidden />
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full bg-transparent text-sm text-ink focus-visible:outline-none"
      >
        <option value="" className="bg-surface text-ink">
          Select location…
        </option>
        {CITIES.map((city) => (
          <optgroup key={city} label={city} className="bg-surface text-ink">
            {PLACES.filter((p) => p.city === city).map((p) => (
              <option key={p.id} value={p.id} className="bg-surface text-ink">
                {p.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
