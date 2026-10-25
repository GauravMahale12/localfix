"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Booking, PaymentResponse } from "@/lib/booking";
import { formatDate, formatINR } from "@/lib/format";
import { loadRazorpay } from "@/lib/razorpay";

type Checkout = { orderId: string; amountPaise: number; currency: string; keyId: string };
type RazorpayResult = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };

const btn = "rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60";
const primary = `${btn} bg-blue-600 text-white hover:bg-blue-700`;
const outline = `${btn} border border-line text-ink hover:bg-blue-50/60 dark:hover:bg-white/5`;

export default function PaymentPanel({ booking, onChanged }: { booking: Booking; onChanged: () => void }) {
  const [info, setInfo] = useState<PaymentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [disputing, setDisputing] = useState(false);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      setInfo(await api<PaymentResponse>(`/api/payments/bookings/${booking.id}`));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load the payment");
    }
  }, [booking.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const fail = (e: unknown, fallback: string) => setError(e instanceof ApiError ? e.message : fallback);

  async function run(action: () => Promise<unknown>, fallback: string) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
      onChanged();
    } catch (e) {
      fail(e, fallback);
    } finally {
      setBusy(false);
    }
  }

  const chooseCash = () =>
    run(() => api(`/api/payments/bookings/${booking.id}/choose`, { body: { method: "CASH" } }), "Could not save your choice");

  async function payOnline() {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ checkout: Checkout }>(`/api/payments/bookings/${booking.id}/choose`, {
        body: { method: "ONLINE" },
      });
      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) throw new ApiError(0, "Could not load the payment window. Check your connection");

      const checkout = new window.Razorpay({
        key: res.checkout.keyId,
        amount: res.checkout.amountPaise,
        currency: res.checkout.currency,
        order_id: res.checkout.orderId,
        name: "LocalFix",
        description: `${booking.service.name} by ${booking.provider.name}`,
        theme: { color: "#2563eb" },
        handler: async (result: RazorpayResult) => {
          try {
            await api(`/api/payments/bookings/${booking.id}/verify-online`, { body: result });
            await load();
            onChanged();
          } catch (e) {
            fail(e, "We could not verify your payment. If money was deducted, contact support");
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      checkout.open();
    } catch (e) {
      fail(e, "Could not start the online payment");
      setBusy(false);
    }
  }

  const confirmPaid = () => run(() => api(`/api/payments/bookings/${booking.id}/confirm`, { body: {} }), "Could not confirm");

  const sendDispute = () => {
    if (reason.trim().length < 5) return setError("Please explain in a few words (at least 5 characters)");
    return run(
      () => api(`/api/payments/bookings/${booking.id}/dispute`, { body: { reason: reason.trim() } }),
      "Could not send your report"
    ).then(() => setDisputing(false));
  };

  if (!info && !error) return <div className="h-16 animate-pulse rounded-2xl bg-blue-50/70 dark:bg-white/5" />;

  const payment = info?.payment ?? null;
  const amount = info?.finalAmount ?? booking.finalAmount ?? 0;

  let body: React.ReactNode = null;

  if (info) {
    if (!payment || payment.status === "FAILED") {
      body = (
        <>
          {payment?.status === "FAILED" && (
            <p className="text-sm text-muted">
              The last payment was not confirmed{payment.resolvedNote ? `: ${payment.resolvedNote}` : "."} Please choose how to pay.
            </p>
          )}
          <p className="text-sm text-muted">How would you like to pay {formatINR(amount)}?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={chooseCash} disabled={busy} className={outline}>Pay by cash</button>
            <button type="button" onClick={payOnline} disabled={busy} className={primary}>Pay online</button>
          </div>
        </>
      );
    } else if (payment.status === "PENDING" && payment.method === "CASH") {
      body = (
        <>
          <p className="text-sm text-ink">
            You chose to pay <strong>{formatINR(amount)}</strong> in cash. Waiting for the provider to confirm they received it.
          </p>
          <div>
            <button type="button" onClick={payOnline} disabled={busy} className={outline}>Pay online instead</button>
          </div>
        </>
      );
    } else if (payment.status === "PENDING") {
      body = (
        <>
          <p className="text-sm text-ink">Your online payment of <strong>{formatINR(amount)}</strong> is not complete yet.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={payOnline} disabled={busy} className={primary}>Pay online now</button>
            <button type="button" onClick={chooseCash} disabled={busy} className={outline}>Pay by cash instead</button>
          </div>
        </>
      );
    } else if (payment.status === "AWAITING_CONFIRMATION") {
      body = (
        <>
          <p className="text-sm text-ink">
            The provider says they received <strong>{formatINR(amount)}</strong> in cash. Is that right?
          </p>
          {disputing ? (
            <div className="flex flex-col gap-2">
              <textarea
                rows={2}
                maxLength={300}
                placeholder="What happened? For example: I have not paid yet"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
              />
              <div className="flex gap-2">
                <button type="button" onClick={sendDispute} disabled={busy} className={primary}>Send to our team</button>
                <button type="button" onClick={() => setDisputing(false)} className={outline}>Back</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={confirmPaid} disabled={busy} className={primary}>Confirm I paid</button>
              <button type="button" onClick={() => setDisputing(true)} disabled={busy} className={outline}>I didn&apos;t pay</button>
            </div>
          )}
        </>
      );
    } else if (payment.status === "DISPUTED") {
      body = (
        <p className="text-sm text-ink">
          You reported a problem with this payment. Our team is reviewing it and will update this page.
        </p>
      );
    } else if (payment.status === "PAID") {
      body = (
        <p className="text-sm font-semibold text-green-700 dark:text-green-400">
          ✓ Paid {formatINR(payment.amount)} by {payment.method === "CASH" ? "cash" : "online payment"}
          {payment.paidAt ? ` on ${formatDate(payment.paidAt)}` : ""}.
        </p>
      );
    } else {
      body = <p className="text-sm text-ink">This payment was refunded.</p>;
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