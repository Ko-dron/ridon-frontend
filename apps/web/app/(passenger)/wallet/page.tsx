"use client";

import { useCallback, useEffect, useState } from "react";
import type { PayMethod } from "@ridon/shared";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import { walletApi, type TopupResult, type WalletBalance, type WalletTxn } from "@/lib/wallet";

export default function WalletPage() {
  const { ready } = useSession();
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [txns, setTxns] = useState<WalletTxn[]>([]);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayMethod>("momo");
  const [pending, setPending] = useState<TopupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const [b, t] = await Promise.all([walletApi.get(), walletApi.transactions()]);
    setBalance(b);
    setTxns(t.transactions);
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  async function topup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setError("Enter an amount");
      return;
    }
    setLoading(true);
    try {
      const res = await walletApi.topup({ amount: amt, method });
      setPending(res);
      setAmount("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start top-up");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Wallet" backHref="/home" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        {/* Balance */}
        <section className="rounded-card bg-gradient-to-br from-brand to-brand-strong p-5 text-white shadow-lift">
          <p className="text-sm opacity-80">Available balance</p>
          <p className="mt-1 font-display text-4xl font-semibold">
            {balance ? `${balance.currency} ${balance.balance.toFixed(2)}` : "…"}
          </p>
        </section>

        {/* Top up */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Top up</h2>
          <form onSubmit={topup} className="mt-3 flex flex-wrap items-end gap-2">
            <label className="flex-1">
              <span className="mb-1 block text-xs text-muted">Amount (GHS)</span>
              <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="50" />
            </label>
            <label className="w-36">
              <span className="mb-1 block text-xs text-muted">Method</span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PayMethod)}
                className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <option value="momo" className="bg-surface text-ink">Mobile Money</option>
                <option value="card" className="bg-surface text-ink">Card</option>
              </select>
            </label>
            <Button type="submit" disabled={loading}>
              {loading ? "…" : "Top up"}
            </Button>
          </form>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          {pending && (
            <div className="mt-3 rounded-control bg-surface-2 p-3 text-sm">
              <p className="text-muted">
                Complete payment to credit your wallet. Reference{" "}
                <span className="font-mono text-ink">{pending.reference}</span>
                {pending.provider === "mock" && " (mock mode — no live charge)."}
              </p>
              <a
                href={pending.authorizationUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-medium text-brand hover:underline"
              >
                Open checkout →
              </a>
            </div>
          )}
        </section>

        {/* Transactions */}
        <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
          <h2 className="font-display text-lg font-semibold text-ink">Transactions</h2>
          {txns.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No transactions yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {txns.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-medium text-ink capitalize">{t.type}</p>
                    <p className="text-xs text-muted">{new Date(t.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className={t.type === "credit" ? "font-semibold text-go" : "font-semibold text-danger"}>
                      {t.type === "credit" ? "+" : "−"}GHS {Number(t.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted">Bal GHS {Number(t.balanceAfter).toFixed(2)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
