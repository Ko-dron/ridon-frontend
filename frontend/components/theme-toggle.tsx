"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

/** Accessible light/dark toggle. Hydration-safe (renders after mount). */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";
  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border bg-surface-2 text-ink transition hover:bg-border/40"
    >
      {mounted ? (isDark ? "☀️" : "🌙") : ""}
    </button>
  );
}
