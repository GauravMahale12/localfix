"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import BookingCard from "@/components/customer/BookingCard";
import { api, ApiError } from "@/lib/api";
import type { Booking } from "@/lib/booking";

type Filter = "all" | "active" | "completed" | "closed";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "closed", label: "Declined or cancelled" },
];

const MATCH: Record<Filter, string[] | null> = {
  all: null,
  active: ["PENDING", "ACCEPTED", "IN_PROGRESS"],
  completed: ["COMPLETED"],
  closed: ["REJECTED", "CANCELLED"],
};

function Notice({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
      <p className="text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function BookingsView() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const isCustomer = user?.role === "CUSTOMER";

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api<{ bookings: Booking[] }>("/api/bookings");
      setBookings(data.bookings);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load your bookings");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!isCustomer) return;
    void load();
    // Statuses change on the provider's side, so refresh when the customer returns to this tab
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [isCustomer, load]);

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-surface/70" />;

  if (!user) {
    return (
      <Notice
        title="Log in to see your bookings"
        text="Your booking requests and their status appear here."
        action={
          <Link href="/login?next=/bookings" className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
            Log in / Sign up
          </Link>
        }
      />
    );
  }

  if (!isCustomer) {
    return <Notice title="Customer accounts only" text="This page lists the bookings of customer accounts." />;
  }

  const allowed = MATCH[filter];
  const shown = bookings?.filter((b) => !allowed || allowed.includes(b.status)) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">My bookings</h1>
          <p className="mt-1 text-muted">Follow your requests, pay after the job, and leave a review.</p>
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

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter bookings">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
              filter === f.key
                ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                : "border-line bg-surface text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      {bookings === null && !error ? (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-3xl bg-surface/70" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Notice
          title={bookings && bookings.length > 0 ? "Nothing in this view" : "No bookings yet"}
          text={bookings && bookings.length > 0 ? "Try another filter." : "When you book a service, it shows up here."}
          action={
            !bookings || bookings.length === 0 ? (
              <Link href="/search" className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
                Find a provider
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {shown.map((b) => (
            <BookingCard key={b.id} b={b} onChanged={() => void load()} />
          ))}
        </div>
      )}
    </div>
  );
}