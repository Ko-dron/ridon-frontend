import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Reveal } from "@/components/reveal";
import { Button } from "@/components/ui/button";

const features = [
  {
    id: "bidding",
    badge: "Fair fares",
    title: "Name your price",
    body: "Set the fare you want and let nearby drivers bid. Sort offers by cheapest, top-rated, or fastest — then accept in one tap.",
    accent: "bg-accent/15 text-accent",
  },
  {
    id: "safety",
    badge: "Women's Safety Mode",
    title: "Verified female drivers",
    body: "Travel with verified female drivers, a persistent SOS button, live trip-sharing, and automatic route-deviation alerts.",
    accent: "bg-danger/15 text-danger",
  },
  {
    id: "multimodal",
    badge: "Multi-modal",
    title: "Car, moto, e-bike, bus",
    body: "Pick the right ride for the moment — economy cars, motorcycles, e-bikes, scooters, and city buses, all in one app.",
    accent: "bg-go/15 text-go",
  },
  {
    id: "momo",
    badge: "Local payments",
    title: "Mobile Money first",
    body: "Pay with MTN, Telecel, or AirtelTigo Mobile Money, cards, cash, or your in-app wallet. Built for Ghana, from day one.",
    accent: "bg-info/15 text-info",
  },
];

const stats = [
  { value: "5", label: "transport modes" },
  { value: "2", label: "cities at launch" },
  { value: "24/7", label: "safety monitoring" },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_-10%,rgb(var(--brand)/0.18),transparent),radial-gradient(40%_40%_at_0%_20%,rgb(var(--go)/0.12),transparent)]"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2 md:py-28">
          <Reveal>
            <div>
              <span className="inline-flex items-center gap-2 rounded-pill bg-surface-2 px-3 py-1 text-xs font-medium text-muted">
                <span className="h-2 w-2 rounded-full bg-go" /> Launching in Kumasi &amp; Accra
              </span>
              <h1 className="mt-5 font-display text-display font-bold">
                Move freely.
                <br />
                <span className="text-brand">Ride safely.</span>
              </h1>
              <p className="mt-5 max-w-md text-lg text-muted">
                Ridon is the AI-assisted mobility &amp; delivery super-app for African cities — fair
                fare bidding, real safety, and Mobile Money built in.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register">
                  <Button size="lg">Get the app</Button>
                </Link>
                <Link href="/onboard-driver">
                  <Button size="lg" variant="secondary">
                    Drive with Ridon
                  </Button>
                </Link>
              </div>
              <dl className="mt-10 flex gap-8">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dt className="font-display text-2xl font-semibold text-ink">{s.value}</dt>
                    <dd className="text-sm text-muted">{s.label}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>

          {/* Phone-ish booking mock */}
          <Reveal delay={0.08}>
            <div className="relative mx-auto w-full max-w-sm">
              <div className="rounded-card border border-border bg-surface p-3 shadow-lift">
                <div className="aspect-[3/4] overflow-hidden rounded-[12px] bg-[linear-gradient(160deg,rgb(var(--brand)/0.18),rgb(var(--go)/0.14))]">
                  <div className="flex h-full flex-col justify-end p-4">
                    <div className="glass rounded-card p-4">
                      <p className="text-xs font-medium text-muted">Your fare</p>
                      <div className="mt-1 flex items-baseline gap-1">
                        <span className="font-display text-3xl font-bold">GHS 24</span>
                        <span className="text-sm text-muted">· 7.2 km</span>
                      </div>
                      <div className="mt-3 space-y-2">
                        <OfferRow name="Esi A." rating="4.95" eta="3 min" price="GHS 23" safety />
                        <OfferRow name="Yaw D." rating="4.85" eta="5 min" price="GHS 25" />
                      </div>
                      <Button className="mt-3 w-full" size="sm">
                        Accept best offer
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16" id="features">
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f, i) => (
            <Reveal key={f.id} delay={i * 0.04}>
              <article id={f.id} className="h-full rounded-card border border-border bg-surface p-6 shadow-soft">
                <span className={`inline-block rounded-pill px-2.5 py-1 text-xs font-medium ${f.accent}`}>
                  {f.badge}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold">{f.title}</h3>
                <p className="mt-2 text-muted">{f.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Driver CTA */}
      <section id="drivers" className="mx-auto max-w-6xl px-4 pb-24">
        <Reveal>
          <div className="overflow-hidden rounded-card bg-brand p-10 text-white shadow-lift">
            <h2 className="font-display text-3xl font-bold">Earn more, keep more.</h2>
            <p className="mt-2 max-w-lg text-white/80">
              Lower commissions, daily Mobile Money payouts, and a dashboard that shows you where
              demand is heading next.
            </p>
            <Link href="/onboard-driver" className="mt-6 inline-block">
              <Button variant="secondary" size="lg">
                Start driving
              </Button>
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-8 text-sm text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Ridon. Built for Africa.</p>
          <p>Kumasi · Accra · and beyond</p>
        </div>
      </footer>
    </div>
  );
}

function OfferRow({
  name,
  rating,
  eta,
  price,
  safety,
}: {
  name: string;
  rating: string;
  eta: string;
  price: string;
  safety?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-control bg-surface px-3 py-2 text-sm">
      <div>
        <p className="flex items-center gap-1 font-medium">
          {name}
          {safety && (
            <span className="rounded-pill bg-danger/15 px-1.5 text-[10px] font-medium text-danger">
              ♀ verified
            </span>
          )}
        </p>
        <p className="text-xs text-muted">
          ★ {rating} · {eta}
        </p>
      </div>
      <span className="font-display font-semibold">{price}</span>
    </div>
  );
}
