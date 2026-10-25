"use client";

import { useState } from "react";
import CashPanel from "@/components/provider/CashPanel";
import { api, ApiError } from "@/lib/api";
import { STATUS_TONE } from "@/lib/booking";
import { formatDateTime, formatINR } from "@/lib/format";
import { PROVIDER_LABEL, type ProviderBooking } from "@/lib/providerBooking";

type Panel = null | "reject" | "cancel" | "complete";

const base = "rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60";
const primary = `${base} bg-blue-600 text-white hover:bg-blue-700`;
const outline = `${base} border border-line text-ink hover:bg-blue-50/60 dark:hover:bg-white/5`;
const danger = `${base} border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10`;
const field =
  "w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

export default function RequestCard({ b, onChanged }: { b: ProviderBooking; onChanged: () => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const max = Math.floor(b.estimatedPrice * 1.5 * 100) / 100;
  const shared = b.status === "ACCEPTED" || b.status === "IN_PROGRESS" || b.status === "COMPLETED";

  async function act(path: string, body: unknown = {}) {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/providers/me/bookings/${b.id}/${path}`, { body });
      setPanel(null);
      setReason("");
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again");
    } finally {
      setBusy(false);
    }
  }

  function open(next: Panel) {
    setError(null);
    setReason("");
    setPanel(next);
  }

  function decline() {
    const r = reason.trim();
    if (r && r.length < 3) return setError("Reason is too short");
    return act("reject", r ? { reason: r } : {});
  }

  function cancelJob() {
    const r = reason.trim();
    if (r.length < 5) return setError("Please give a reason (at least 5 characters)");
    return act("cancel", { reason: r });
  }

  function complete() {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) return setError("Enter the final amount");
    if (n > max) return setError(`The final amount cannot be more than ${formatINR(max)} (50% above the estimate)`);
    return act("complete", { finalAmount: n });
  }

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">{b.service.name}</h3>
          <p className="text-sm text-muted">for {b.customer.name}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_TONE[b.status]}`}>{PROVIDER_LABEL[b.status]}</span>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">When</dt>
          <dd className="font-semibold text-ink">{formatDateTime(b.scheduledStart)}</dd>
        </div>
        <div>
          <dt className="text-muted">Area</dt>
          <dd className="font-semibold text-ink">{b.address.city} {b.address.pincode}</dd>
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

      {b.notes && <p className="rounded-xl bg-blue-50/60 px-4 py-2 text-sm text-ink/80 dark:bg-white/5">Customer note: {b.notes}</p>}

      {shared ? (
        <div className="flex flex-col gap-1 rounded-2xl border border-line p-4 text-sm">
          <p className="font-bold text-ink">Customer details</p>
          <p className="text-ink">{b.customer.name}</p>
          {b.customer.phone && (
            <a href={`tel:${b.customer.phone}`} className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
              📞 {b.customer.phone}
            </a>
          )}
          {b.customer.email && (
            <a href={`mailto:${b.customer.email}`} className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
              ✉ {b.customer.email}
            </a>
          )}
          {b.address.line1 && (
            <p className="mt-1 text-ink">
              {b.address.label}: {b.address.line1}, {b.address.city} {b.address.pincode}
            </p>
          )}
          {b.address.latitude !== undefined && b.address.longitude !== undefined && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${b.address.latitude},${b.address.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Open location in Maps ↗
            </a>
          )}
        </div>
      ) : (
        b.status === "PENDING" && (
          <p className="text-xs text-muted">The customer&apos;s phone, email and exact address are shared once you accept.</p>
        )
      )}

      {b.statusReason && (b.status === "REJECTED" || b.status === "CANCELLED") && (
        <p className="text-sm text-muted">Reason: {b.statusReason}</p>
      )}

      {/* Actions */}
      {b.status === "PENDING" && panel === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => act("accept")} disabled={busy} className={primary}>
            {busy ? "Please wait…" : "Accept"}
          </button>
          <button type="button" onClick={() => open("reject")} disabled={busy} className={outline}>Decline</button>
        </div>
      )}

      {b.status === "ACCEPTED" && panel === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => act("start")} disabled={busy} className={primary}>
            {busy ? "Please wait…" : "Start job"}
          </button>
          <button type="button" onClick={() => open("cancel")} disabled={busy} className={danger}>Cancel job</button>
        </div>
      )}

      {b.status === "IN_PROGRESS" && panel === null && (
        <div>
          <button type="button" onClick={() => open("complete")} className={primary}>Complete job</button>
        </div>
      )}

      {panel === "reject" && (
        <div className="flex flex-col gap-2">
          <input type="text" maxLength={300} placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
          <div className="flex gap-2">
            <button type="button" onClick={decline} disabled={busy} className={danger}>{busy ? "Please wait…" : "Decline request"}</button>
            <button type="button" onClick={() => setPanel(null)} className={outline}>Back</button>
          </div>
        </div>
      )}

      {panel === "cancel" && (
        <div className="flex flex-col gap-2">
          <input type="text" maxLength={300} placeholder="Why are you cancelling? (the customer will see this)" value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
          <div className="flex gap-2">
            <button type="button" onClick={cancelJob} disabled={busy} className={danger}>{busy ? "Please wait…" : "Cancel this job"}</button>
            <button type="button" onClick={() => setPanel(null)} className={outline}>Back</button>
          </div>
        </div>
      )}

      {panel === "complete" && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">Final amount (₹)</span>
            <input
              type="number"
              min={1}
              max={max}
              placeholder={String(b.estimatedPrice)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              className={field}
            />
          </label>
          <p className="text-xs text-muted">Estimate {formatINR(b.estimatedPrice)}. You can charge up to {formatINR(max)} (50% above the estimate).</p>
          {Number(amount) > 0 && (
            <p className="text-sm font-semibold text-ink">The customer will be asked to pay {formatINR(Number(amount))}.</p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={complete} disabled={busy} className={primary}>{busy ? "Please wait…" : "Complete job"}</button>
            <button type="button" onClick={() => setPanel(null)} className={outline}>Back</button>
          </div>
        </div>
      )}

      {b.status === "COMPLETED" && b.finalAmount !== null && (
        <CashPanel bookingId={b.id} finalAmount={b.finalAmount} onChanged={onChanged} />
      )}

      {b.status === "COMPLETED" && b.review && (
        <p className="text-sm text-ink">
          Customer rating <span className="text-amber-500">{"★".repeat(b.review.rating)}</span>
          <span className="text-slate-300 dark:text-slate-600">{"★".repeat(5 - b.review.rating)}</span>
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}
    </article>
  );
}