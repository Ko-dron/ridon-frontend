"use client";

import { useCallback, useEffect, useState } from "react";
import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSession } from "@/lib/session";
import { ApiError } from "@/lib/api";
import {
  orgsApi,
  type OrgDetail,
  type OrgListItem,
  type Statement,
} from "@/lib/organizations";

export default function OrganizationsPage() {
  const { ready } = useSession();
  const [orgs, setOrgs] = useState<OrgListItem[]>([]);
  const [selected, setSelected] = useState<OrgDetail | null>(null);
  const [statement, setStatement] = useState<Statement | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(async () => {
    const { organizations } = await orgsApi.list();
    setOrgs(organizations);
  }, []);

  useEffect(() => {
    if (ready) void loadList();
  }, [ready, loadList]);

  const myRole = orgs.find((o) => o.id === selected?.id)?.role;
  const isManager = myRole === "owner" || myRole === "admin";

  async function open(id: string) {
    setError(null);
    setStatement(null);
    try {
      const [{ organization }, stmt] = await Promise.all([
        orgsApi.get(id),
        orgsApi.statement(id).catch(() => null),
      ]);
      setSelected(organization);
      if (stmt) setStatement(stmt.statement);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not open organization");
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { organization } = await orgsApi.create({ name: name.trim() });
      setName("");
      await loadList();
      await open(organization.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create organization");
    } finally {
      setBusy(false);
    }
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !phone.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await orgsApi.addMember(selected.id, { phone: phone.trim(), role: "member" });
      setPhone("");
      await open(selected.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add member");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(userId: string) {
    if (!selected) return;
    try {
      await orgsApi.removeMember(selected.id, userId);
      await open(selected.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove member");
    }
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>;

  return (
    <div className="min-h-dvh bg-surface-2">
      <AppBar title="Business accounts" backHref="/home" />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        {error && (
          <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {!selected ? (
          <>
            {/* Org list */}
            <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
              <h2 className="font-display text-lg font-semibold text-ink">Your organizations</h2>
              {orgs.length === 0 ? (
                <p className="mt-3 text-sm text-muted">You don&apos;t belong to any yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {orgs.map((o) => (
                    <li key={o.id}>
                      <button
                        onClick={() => open(o.id)}
                        className="flex w-full items-center justify-between py-3 text-left hover:opacity-80"
                      >
                        <span className="text-sm font-medium text-ink">{o.name}</span>
                        <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-xs capitalize text-muted">
                          {o.role}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Create */}
            <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
              <h2 className="font-display text-lg font-semibold text-ink">Create an organization</h2>
              <form onSubmit={create} className="mt-3 flex gap-2">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Ltd" />
                <Button type="submit" disabled={busy || !name.trim()}>
                  Create
                </Button>
              </form>
              <p className="mt-2 text-xs text-muted">You become the owner and can add team members.</p>
            </section>
          </>
        ) : (
          <>
            <button onClick={() => setSelected(null)} className="text-sm text-muted hover:text-ink">
              ← All organizations
            </button>

            {/* Statement */}
            <section className="rounded-card bg-gradient-to-br from-brand to-brand-strong p-5 text-white shadow-lift">
              <p className="text-sm opacity-80">{selected.name} · this month</p>
              <p className="mt-1 font-display text-4xl font-semibold">
                {statement ? `${statement.currency} ${statement.amount.toFixed(2)}` : "—"}
              </p>
              <p className="mt-1 text-sm opacity-90">
                {statement ? `${statement.trips} billed trips` : "Billing visible to owners/admins"}
              </p>
            </section>

            {statement && statement.byMember.length > 0 && (
              <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
                <h2 className="font-display text-lg font-semibold text-ink">Spend by member</h2>
                <ul className="mt-3 divide-y divide-border">
                  {statement.byMember.map((m) => (
                    <li key={m.userId} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-ink">{m.name}</span>
                      <span className="text-muted">
                        {m.trips} trips · GHS {m.amount.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Members */}
            <section className="rounded-card border border-border bg-surface p-4 shadow-soft">
              <h2 className="font-display text-lg font-semibold text-ink">Members</h2>
              <ul className="mt-3 divide-y divide-border">
                {selected.members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-medium text-ink">{m.user.fullName}</p>
                      <p className="text-xs text-muted">{m.user.phone}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-xs capitalize text-muted">
                        {m.role}
                      </span>
                      {isManager && m.role !== "owner" && (
                        <Button variant="ghost" size="sm" onClick={() => removeMember(m.user.id)}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              {isManager && (
                <form onSubmit={addMember} className="mt-3 flex gap-2 border-t border-border pt-3">
                  <Input
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Add member by phone"
                  />
                  <Button type="submit" disabled={busy || !phone.trim()}>
                    Add
                  </Button>
                </form>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
