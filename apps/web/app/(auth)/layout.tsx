import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-surface-2 px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2 font-display text-xl font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-control bg-brand text-white">
            R
          </span>
          Ridon
        </Link>
        <div className="rounded-card border border-border bg-surface p-6 shadow-soft sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
