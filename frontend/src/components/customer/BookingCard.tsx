"use client";

import Link from "next/link";
import { useState } from "react";
import PaymentPanel from "@/components/customer/PaymentPanel";
import ReviewForm from "@/components/customer/ReviewForm";
import { api, ApiError } from "@/lib/api";
import { STATUS_LABEL, STATUS_TONE, type Booking } from "@/lib/booking";
import { formatDateTime, formatINR } from "@/lib/format";

export default function BookingCard({ b, onChanged }: { b: Booking; onChanged: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/bookings/${b.id}/cancel`, { method: "POST" });
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel. Please try again");
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">{b.service.name}</h3>
          <p className="text-sm text-muted">
            with{" "}
            <Link
              href={`/providers/${b.provider.id}?service=${b.service.slug}`}
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              {b.provider.name}
            </Link>
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_TONE[b.status]}`}>{STATUS_LABEL[b.status]}</span>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">When</dt>
          <dd className="font-semibold text-ink">{formatDateTime(b.scheduledStart)}</dd>
        </div>
        <div>
          <dt className="text-muted">Where</dt>
          <dd className="font-semibold text-ink">{b.address.label}: {b.address.line1}</dd>
        </div>
        <div>
          <dt className="text-muted">Estimate</dt>
          <dd className="font-semibold text-ink">{formatINR(b.estimatedPrice)}</dd>
        </div>
        {b.finalAmount !== null && (
          <div>
            <dt className="text-muted">Final amount</dt>
            <dd className="font-semibold text-ink">{formatINR(b.finalAmount)}</dd>
          </div>
        )}
      </dl>

      {b.notes && <p className="rounded-xl bg-blue-50/60 px-4 py-2 text-sm text-ink/80 dark:bg-white/5">Your note: {b.notes}</p>}
      {b.statusReason && (b.status === "REJECTED" || b.status === "CANCELLED") && (
        <p className="text-sm text-muted">Reason: {b.statusReason}</p>
      )}

      {b.status === "PENDING" && (
        <div className="flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-sm font-semibold text-ink">Cancel this request?</span>
              <button type="button" onClick={cancel} disabled={busy} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {busy ? "Cancelling…" : "Yes, cancel"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-blue-50/60 dark:hover:bg-white/5">
                Keep it
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
            >
              Cancel request
            </button>
          )}
          <span className="text-xs text-muted">You can cancel until the provider accepts.</span>
        </div>
      )}

      {b.status === "ACCEPTED" && (
        <p className="text-sm text-muted">The provider accepted your request and will arrive at the scheduled time.</p>
      )}
      {b.status === "IN_PROGRESS" && <p className="text-sm text-muted">The job has started. Payment opens when it is completed.</p>}

      {b.status === "COMPLETED" && (
        <>
          <PaymentPanel booking={b} onChanged={onChanged} />
          {b.review ? (
            <p className="text-sm text-ink">
              You rated this job <span className="text-amber-500">{"★".repeat(b.review.rating)}</span>
              <span className="text-slate-300 dark:text-slate-600">{"★".repeat(5 - b.review.rating)}</span>
            </p>
          ) : (
            <ReviewForm bookingId={b.id} onDone={onChanged} />
          )}
        </>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}
    </article>
  );
}