"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ridesApi } from "@/lib/rides";
import { ApiError } from "@/lib/api";

export function RateForm({ rideId, onDone }: { rideId: string; onDone: () => void }) {
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (score < 1) {
      setError("Tap a star to rate your trip");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await ridesApi.rate(rideId, { score, comment: comment || undefined });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not submit rating");
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-soft">
      <h2 className="font-display text-lg font-semibold text-ink">How was your trip?</h2>
      <div className="mt-3 flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            aria-checked={score === n}
            role="radio"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setScore(n)}
            className="text-3xl leading-none transition-transform hover:scale-110"
          >
            <span className={n <= (hover || score) ? "text-accent" : "text-border"}>★</span>
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Add a comment (optional)"
        rows={2}
        className="mt-3 w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <Button className="mt-3 w-full" onClick={submit} disabled={submitting}>
        {submitting ? "Submitting…" : "Submit rating"}
      </Button>
    </div>
  );
}
