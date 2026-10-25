"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { PaymentResponse } from "@/lib/booking";
import { formatINR } from "@/lib/format";

export default function CashPanel({
  bookingId,
  finalAmount,
  onChanged,
}: {
  bookingId: string;
  finalAmount: number;
  onChanged: () => void;
}) {
  const [info, setInfo] = useState<PaymentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setInfo(await api<PaymentResponse>(`/api/payments/bookings/${bookingId}`));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load the payment");
    }
  }, [bookingId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function received() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/payments/bookings/${bookingId}/cash-received`, { body: {} });
      await load();
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save. Please try again");
    } finally {
      setBusy(false);
    }
  }

  if (!info && !error) return <div className="h-14 animate-pulse rounded-2xl bg-blue-50/70 dark:bg-white/5" />;

  const p = info?.payment ?? null;
  let body: React.ReactNode = null;

  if (info) {
    if (!p) {
      body = <p className="text-sm text-ink">Waiting for the customer to choose how to pay {formatINR(finalAmount)} (cash or online).</p>;
    } else if (p.status === "PAID") {
      body = (
        <p className="text-sm font-semibold text-green-700 dark:text-green-400">
          ✓ Paid {formatINR(p.amount)} by {p.method === "CASH" ? "cash" : "online payment"}.
        </p>
      );
    } else if (p.status === "DISPUTED") {
      body = <p className="text-sm text-ink">The customer reported a problem with this payment. Our team is reviewing it.</p>;
    } else if (p.method === "CASH" && p.status === "PENDING") {
      body = (
        <>
          <p className="text-sm text-ink">
            The customer will pay <strong>{formatINR(p.amount)}</strong> in cash. Once you have received it, confirm below.
          </p>
          <div>
            <button
              type="button"
              onClick={received}
              disabled={busy}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "I received the cash"}
            </button>
          </div>
        </>
      );
    } else if (p.status === "AWAITING_CONFIRMATION") {
      body = <p className="text-sm text-ink">You marked the cash as received. Waiting for the customer to confirm.</p>;
    } else if (p.method === "ONLINE" && p.status === "PENDING") {
      body = <p className="text-sm text-ink">The customer is paying online. This updates automatically once it is complete.</p>;
    } else {
      body = <p className="text-sm text-ink">The last payment was not confirmed. The customer will choose how to pay again.</p>;
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-blue-50/60 p-4 dark:bg-white/5">
      <p className="text-sm font-bold text-ink">Payment</p>
      {body}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}