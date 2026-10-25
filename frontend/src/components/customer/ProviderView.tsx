"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Stars from "@/components/Stars";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatDateTime, formatINR, formatTime } from "@/lib/format";
import { durationLabel } from "@/lib/time";
import type { Address } from "@/lib/types";

type Provider = {
  providerId: string;
  name: string;
  bio: string | null;
  experienceYears: number;
  city: string;
  serviceRadiusKm: number;
  avgRating: number;
  reviewCount: number;
  service: { name: string; slug: string };
  startingPrice: number;
  durationMinutes: number;
};

type Review = { rating: number; comment: string | null; createdAt: string; customerName: string };

type Booked = {
  id: string;
  scheduledStart: string;
  estimatedPrice: number;
  service: { name: string };
  provider: { name: string };
  address: { label: string; line1: string; city: string };
};

const messageOf = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);

export default function ProviderView() {
  const { id } = useParams<{ id: string }>();
  const query = useSearchParams();
  const service = query.get("service") ?? "";
  const addressParam = query.get("address");
  const { user, loading } = useAuth();
  const isCustomer = user?.role === "CUSTOMER";

  const [provider, setProvider] = useState<Provider | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState("");
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booked | null>(null);

  const refreshSlots = useCallback(async () => {
    const data = await api<{ slots: string[] }>(
      `/api/search/providers/${id}/slots?service=${encodeURIComponent(service)}`,
      { auth: false }
    );
    setSlots(data.slots);
  }, [id, service]);

  useEffect(() => {
    if (!service) {
      setLoadError("Choose a service first.");
      setReady(true);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const q = encodeURIComponent(service);
        const [p, s, r] = await Promise.all([
          api<Provider>(`/api/search/providers/${id}?service=${q}`, { auth: false }),
          api<{ slots: string[] }>(`/api/search/providers/${id}/slots?service=${q}`, { auth: false }),
          api<{ reviews: Review[] }>(`/api/reviews/provider/${id}`, { auth: false }),
        ]);
        if (cancelled) return;
        setProvider(p);
        setSlots(s.slots);
        setReviews(r.reviews);
      } catch (e) {
        if (!cancelled) setLoadError(messageOf(e, "Could not load this provider"));
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, service]);

  useEffect(() => {
    if (!isCustomer) return;
    let cancelled = false;
    api<{ addresses: Address[] }>("/api/customers/me/addresses")
      .then((d) => {
        if (cancelled) return;
        setAddresses(d.addresses);
        const pick = d.addresses.find((a) => a.id === addressParam) ?? d.addresses[0];
        setAddressId(pick ? pick.id : "");
      })
      .catch(() => {
        /* the address picker simply stays empty */
      });
    return () => {
      cancelled = true;
    };
  }, [isCustomer, addressParam]);

  // Group the free times by day (Indian time)
  const days = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of slots) {
      const key = formatDate(s);
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return [...map.entries()];
  }, [slots]);
  const activeDay = days.find(([key]) => key === day) ?? days[0];

  async function book() {
    if (!slot || !addressId || !provider) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ booking: Booked }>("/api/bookings", {
        body: {
          providerId: provider.providerId,
          service: provider.service.slug,
          addressId,
          startTime: slot,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      });
      setBooked(res.booking);
    } catch (e) {
      setError(messageOf(e, "Could not send your request. Please try again"));
      if (e instanceof ApiError && e.status === 409) {
        setSlot(null);
        void refreshSlots().catch(() => {});
      }
    } finally {
      setBusy(false);
    }
  }

  const back = `/search${service ? `?service=${service}` : ""}`;
  const here = `/providers/${id}?service=${service}${addressParam ? `&address=${addressParam}` : ""}`;

  if (!ready) return <div className="h-96 animate-pulse rounded-3xl bg-surface/70" />;

  if (loadError || !provider) {
    return (
      <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
        <p className="text-lg font-bold text-ink">{loadError ?? "Provider not found"}</p>
        <Link href={back} className="mt-4 inline-block font-semibold text-blue-600 hover:underline dark:text-blue-400">
          ← Back to search
        </Link>
      </div>
    );
  }

  if (booked) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-8 text-center shadow-xl shadow-blue-900/5">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-2xl font-bold text-white">✓</span>
        <h1 className="mt-4 text-2xl font-extrabold text-ink">Request sent</h1>
        <p className="mt-1 text-muted">
          {booked.provider.name} will accept or decline your request. You can follow it under My bookings.
        </p>
        <dl className="mt-6 grid gap-3 rounded-2xl bg-blue-50/60 p-5 text-left text-sm dark:bg-white/5">
          <div className="flex justify-between gap-4"><dt className="text-muted">Service</dt><dd className="font-semibold text-ink">{booked.service.name}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">When</dt><dd className="font-semibold text-ink">{formatDateTime(booked.scheduledStart)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Where</dt><dd className="text-right font-semibold text-ink">{booked.address.label}, {booked.address.line1}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Estimate</dt><dd className="font-semibold text-ink">{formatINR(booked.estimatedPrice)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted">
          The final amount is set by the provider after the job, up to 50% above the estimate. You pay after the work is done.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/bookings" className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">My bookings</Link>
          <Link href="/" className="rounded-xl border border-line px-5 py-2.5 font-semibold text-ink hover:bg-blue-50/60 dark:hover:bg-white/5">Back to home</Link>
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

  return (
    <div className="flex flex-col gap-6">
      <Link href={back} className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">← Back to results</Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Left: provider and reviews */}
        <div className="flex flex-col gap-6">
          <section className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-3xl font-extrabold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                {provider.name.trim()[0]?.toUpperCase() ?? "?"}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-ink">{provider.name}</h1>
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-500/20 dark:text-green-300">✓ ID verified</span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {provider.service.name} · {provider.city} ·{" "}
                  {provider.experienceYears > 0 ? `${provider.experienceYears} yrs experience` : "New provider"}
                </p>
                <div className="mt-2"><Stars value={provider.avgRating} count={provider.reviewCount} /></div>
              </div>
            </div>

            {provider.bio && <p className="mt-5 leading-relaxed text-ink/80">{provider.bio}</p>}

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-blue-50/60 p-4 dark:bg-white/5">
                <p className="text-muted">Starting from</p>
                <p className="text-xl font-extrabold text-ink">{formatINR(provider.startingPrice)}</p>
              </div>
              <div className="rounded-2xl bg-blue-50/60 p-4 dark:bg-white/5">
                <p className="text-muted">Usual job length</p>
                <p className="text-xl font-extrabold text-ink">{durationLabel(provider.durationMinutes)}</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="text-lg font-bold text-ink">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No reviews yet. Reviews come from customers whose jobs are completed.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {reviews.map((r, i) => (
                  <li key={i} className="border-b border-line pb-4 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-ink">{r.customerName}</p>
                      <p className="text-xs text-muted">{formatDate(r.createdAt)}</p>
                    </div>
                    <p className="text-amber-500" aria-label={`${r.rating} out of 5 stars`}>
                      {"★".repeat(r.rating)}<span className="text-slate-300 dark:text-slate-600">{"★".repeat(5 - r.rating)}</span>
                    </p>
                    {r.comment && <p className="mt-1 text-sm text-ink/80">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right: booking panel */}
        <aside className="h-fit rounded-3xl border border-line bg-surface p-6 shadow-lg shadow-blue-900/5 lg:sticky lg:top-4">
          <h2 className="text-lg font-bold text-ink">Book a time</h2>

          {loading ? (
            <div className="mt-4 h-40 animate-pulse rounded-2xl bg-blue-50/70 dark:bg-white/5" />
          ) : !user ? (
            <div className="mt-3">
              <p className="text-sm text-muted">Log in to pick a time and send your request.</p>
              <Link href={`/login?next=${encodeURIComponent(here)}`} className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">
                Log in / Sign up
              </Link>
            </div>
          ) : !isCustomer ? (
            <p className="mt-3 text-sm text-muted">Only customer accounts can book. Log out and sign up as a customer.</p>
          ) : slots.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No free times in the next 7 days. Please check another provider.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-5">
              <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Days">
                {days.map(([key]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeDay?.[0] === key}
                    onClick={() => {
                      setDay(key);
                      setSlot(null);
                    }}
                    className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${
                      activeDay?.[0] === key
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-line text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {activeDay?.[1].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlot(s)}
                    aria-pressed={slot === s}
                    className={`rounded-xl border px-2 py-2 text-sm font-semibold ${
                      slot === s
                        ? "border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300"
                        : "border-line text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
                    }`}
                  >
                    {formatTime(s)}
                  </button>
                ))}
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Address</span>
                {addresses.length === 0 ? (
                  <Link href={back} className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">
                    Add an address on the search page first
                  </Link>
                ) : (
                  <select value={addressId} onChange={(e) => setAddressId(e.target.value)} className={inputClass}>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}: {a.line1}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Note for the provider (optional)</span>
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder="e.g. Ceiling fan makes a noise"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={inputClass}
                />
              </label>

              {slot && (
                <p className="rounded-xl bg-blue-50/70 px-4 py-3 text-sm text-ink dark:bg-white/5">
                  {formatDateTime(slot)} · about {durationLabel(provider.durationMinutes)} · from {formatINR(provider.startingPrice)}
                </p>
              )}

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={book}
                disabled={!slot || !addressId || busy}
                className="flex h-12 items-center justify-center rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Sending request…" : "Send booking request"}
              </button>
              <p className="text-center text-xs text-muted">You pay after the job. The provider confirms your request first.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}