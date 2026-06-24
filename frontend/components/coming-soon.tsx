import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Placeholder for screens delivered in Phase 1+. Keeps the app navigable. */
export function ComingSoon({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div className="max-w-sm">
        <span className="inline-block rounded-pill bg-surface-2 px-3 py-1 text-xs font-medium text-muted">
          {phase}
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted">
          You&apos;re signed in. This screen ships in the next build phase.
        </p>
        <Link href="/" className="mt-6 inline-block">
          <Button variant="secondary">Back home</Button>
        </Link>
      </div>
    </div>
  );
}
