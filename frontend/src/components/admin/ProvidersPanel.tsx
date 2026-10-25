"use client";

import { useCallback, useEffect, useState } from "react";
import ProviderReviewCard from "@/components/admin/ProviderReviewCard";
import { api, ApiError } from "@/lib/api";
import { ADMIN_STATUS, type AdminProvider, type VerificationStatus } from "@/lib/admin";

const FILTERS: VerificationStatus[] = ["DOCUMENTS_SUBMITTED", "VERIFIED", "REJECTED", "SUSPENDED", "PENDING"];

export default function ProvidersPanel() {
  const [status, setStatus] = useState<VerificationStatus>("DOCUMENTS_SUBMITTED");
  const [list, setList] = useState<AdminProvider[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api<{ providers: AdminProvider[] }>(`/api/admin/providers?status=${status}`);
      setList(data.providers);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load providers");
    } finally {
      setRefreshing(false);
    }
  }, [status]);

  useEffect(() => {
    setList(null);
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter providers">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatus(f)}
              aria-pressed={status === f}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                status === f
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                  : "border-line bg-surface text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
              }`}
            >
              {ADMIN_STATUS[f].label}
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
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-3xl bg-surface/70" />
          ))}
        </div>
      ) : list && list.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
          <p className="text-lg font-bold text-ink">Nothing here</p>
          <p className="mt-1 text-muted">No providers with the status &quot;{ADMIN_STATUS[status].label}&quot; right now.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {list?.map((p) => (
            <ProviderReviewCard key={p.id} p={p} onChanged={() => void load()} />
          ))}
        </div>
      )}
    </div>
  );
}