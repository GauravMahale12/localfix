"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import RequestCard from "@/components/provider/RequestCard";
import { api, ApiError } from "@/lib/api";
import type { ProviderBooking } from "@/lib/providerBooking";

const TABS = [
  { key: "new", label: "New requests", match: ["PENDING"], soonestFirst: true },
  { key: "upcoming", label: "Upcoming", match: ["ACCEPTED"], soonestFirst: true },
  { key: "progress", label: "In progress", match: ["IN_PROGRESS"], soonestFirst: true },
  { key: "done", label: "Completed", match: ["COMPLETED"], soonestFirst: false },
  { key: "closed", label: "Declined or cancelled", match: ["REJECTED", "CANCELLED"], soonestFirst: false },
] as const;

function Notice({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
      <p className="text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function RequestsView() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState<ProviderBooking[] | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("new");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const isProvider = user?.role === "PROVIDER";

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api<{ bookings: ProviderBooking[] }>("/api/providers/me/bookings");
      setBookings(data.bookings);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load your bookings");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!isProvider) return;
    void load();
    // New requests arrive from customers, so refresh when the provider returns to this tab
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [isProvider, load]);

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-surface/70" />;

  if (!user) {
    return (
      <Notice
        title="Log in to see your requests"
        text="Booking requests from customers appear here."
        action={
          <Link href="/login?role=provider&next=/provider/bookings" className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
            Log in / Sign up
          </Link>
        }
      />
    );
  }

  if (!isProvider) return <Notice title="Provider accounts only" text="This page lists booking requests for provider accounts." />;

  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const matching = (match: readonly string[]) => bookings?.filter((b) => match.includes(b.status)) ?? [];
  const shown = [...matching(current.match)].sort((a, b) => {
    const diff = new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime();
    return current.soonestFirst ? diff : -diff;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/provider" className="text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">← Provider dashboard</Link>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">Booking requests</h1>
          <p className="mt-1 text-muted">Accept jobs, run them, and confirm payments.</p>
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
        {TABS.map((t) => {
          const count = matching(t.match).length;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-pressed={tab === t.key}
              className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold ${
                tab === t.key
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                  : "border-line bg-surface text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
              }`}
            >
              {t.label}
              {count > 0 && <span className="rounded-full bg-blue-600 px-2 text-xs text-white">{count}</span>}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}{" "}
          {error.toLowerCase().includes("profile") && (
            <Link href="/provider" className="font-semibold underline">Set up your profile</Link>
          )}
        </p>
      )}

      {bookings === null && !error ? (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-3xl bg-surface/70" />
          ))}
        </div>
      ) : shown.length === 0 && !error ? (
        <Notice title="Nothing here" text={`No ${current.label.toLowerCase()} at the moment.`} />
      ) : (
        <div className="flex flex-col gap-4">
          {shown.map((b) => (
            <RequestCard key={b.id} b={b} onChanged={() => void load()} />
          ))}
        </div>
      )}
    </div>
  );
}