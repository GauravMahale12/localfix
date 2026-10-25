"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { AdminPayment } from "@/lib/admin";
import { formatDateTime, formatINR } from "@/lib/format";

type Kind = "DISPUTED" | "AWAITING_CONFIRMATION";

const KINDS: { key: Kind; label: string }[] = [
  { key: "DISPUTED", label: "Disputed" },
  { key: "AWAITING_CONFIRMATION", label: "Cash unconfirmed for 48+ hours" },
];

const base = "rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60";

function PaymentCard({ p, onChanged }: { p: AdminPayment; onChanged: () => void }) {
  const [outcome, setOutcome] = useState<"PAID" | "NOT_PAID" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve() {
    if (!outcome) return setError("Choose what happened");
    if (note.trim().length < 5) return setError("Please write a short note (at least 5 characters)");
    setBusy(true);
    setError(null);
    try {
      await api(`/api/payments/admin/${p.id}/resolve`, { body: { outcome, note: note.trim() } });
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again");
      setBusy(false);
    }
  }

  const option = (value: "PAID" | "NOT_PAID", title: string, text: string) => (
    <label className="cursor-pointer">
      <input
        type="radio"
        name={`outcome-${p.id}`}
        checked={outcome === value}
        onChange={() => setOutcome(value)}
        className="peer sr-only"
      />
      <span className="flex h-full flex-col gap-0.5 rounded-xl border border-line bg-surface p-3 peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:ring-2 peer-checked:ring-blue-600/20 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 dark:peer-checked:bg-blue-500/10">
        <span className="text-sm font-bold text-ink">{title}</span>
        <span className="text-xs text-muted">{text}</span>
      </span>
    </label>
  );

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">
            {p.booking.service.name}: {formatINR(p.amount)}
          </h3>
          <p className="text-sm text-muted">
            {p.method === "UPI" ? "UPI" : p.method === "ONLINE" ? "Online" : "Cash"} payment · provider {p.booking.provider.user.name}
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
          {p.status === "DISPUTED" ? "Disputed" : "Unconfirmed"}
        </span>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Customer</dt>
          <dd className="font-semibold text-ink">{p.booking.customer.name}</dd>
          <dd className="break-all text-muted">{p.booking.customer.email ?? p.booking.customer.phone}</dd>
        </div>
        <div>
          <dt className="text-muted">Provider says received</dt>
          <dd className="font-semibold text-ink">{p.cashMarkedAt ? formatDateTime(p.cashMarkedAt) : "Not marked"}</dd>
        </div>
      </dl>

      {p.disputeReason ? (
        <p className="rounded-xl bg-blue-50/60 px-4 py-2 text-sm text-ink/80 dark:bg-white/5">
          Customer says: {p.disputeReason}
        </p>
      ) : (
        <p className="text-sm text-muted">The customer has not answered since the provider marked it received.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {option("PAID", "The customer paid", "Marks the payment as paid")}
        {option("NOT_PAID", "The customer did not pay", "Marks it unpaid. They can choose how to pay again")}
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink">Note (saved with the decision)</span>
        <input
          type="text"
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Spoke to both. Customer confirmed the cash was handed over"
          className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      <div>
        <button type="button" onClick={resolve} disabled={busy} className={`${base} bg-blue-600 text-white hover:bg-blue-700`}>
          {busy ? "Saving…" : "Save decision"}
        </button>
      </div>
    </article>
  );
}

export default function PaymentsPanel() {
  const [kind, setKind] = useState<Kind>("DISPUTED");
  const [list, setList] = useState<AdminPayment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api<{ payments: AdminPayment[] }>(`/api/payments/admin?status=${kind}`);
      setList(data.payments);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load payments");
    } finally {
      setRefreshing(false);
    }
  }, [kind]);

  useEffect(() => {
    setList(null);
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Payment filter">
          {KINDS.map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={() => setKind(k.key)}
              aria-pressed={kind === k.key}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                kind === k.key
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                  : "border-line bg-surface text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={refreshing}
          className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-blue-50/60 disabled:opacity-60 dark:hover:bg-white/5"
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>
      )}

      {list === null && !error ? (
        <div className="h-56 animate-pulse rounded-3xl bg-surface/70" />
      ) : list && list.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
          <p className="text-lg font-bold text-ink">All clear</p>
          <p className="mt-1 text-muted">No payments need a decision in this list.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {list?.map((p) => (
            <PaymentCard key={p.id} p={p} onChanged={() => void load()} />
          ))}
        </div>
      )}
    </div>
  );
}