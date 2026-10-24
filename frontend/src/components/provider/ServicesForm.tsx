"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { durationLabel } from "@/lib/time";
import type { Profile, ServiceInfo } from "./types";
import { errorBox, inputClass, okBox, primaryButton } from "./ui";

type Row = { checked: boolean; price: string; duration: number };

const DURATIONS = Array.from({ length: 16 }, (_, i) => (i + 1) * 30); // 30 min ... 8 hr

export default function ServicesForm({
  profile,
  services,
  onSaved,
}: {
  profile: Profile;
  services: ServiceInfo[];
  onSaved: () => void;
}) {
  const [rows, setRows] = useState<Record<string, Row>>(() => {
    const out: Record<string, Row> = {};
    for (const s of services) {
      const mine = profile.services.find((p) => p.service.id === s.id);
      out[s.id] = {
        checked: Boolean(mine),
        price: mine ? String(Number(mine.startingPrice)) : "",
        duration: mine?.durationMinutes ?? 120,
      };
    }
    return out;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function patch(id: string, change: Partial<Row>) {
    setRows((r) => ({ ...r, [id]: { ...r[id], ...change } }));
    setSaved(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const chosen = services.filter((s) => rows[s.id]?.checked);
    if (chosen.length === 0) return setError("Choose at least one service");

    const payload = [];
    for (const s of chosen) {
      const price = Number(rows[s.id].price);
      if (!Number.isFinite(price) || price < 50 || price > 100000) {
        return setError(`Enter a starting price for ${s.name} between ₹50 and ₹1,00,000`);
      }
      payload.push({ serviceId: s.id, startingPrice: price, durationMinutes: rows[s.id].duration });
    }

    setBusy(true);
    try {
      await api("/api/providers/me/services", { method: "PUT", body: { services: payload } });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save. Please try again");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        The starting price is what customers see. After the job, you enter the final amount (up to 50% above it).
      </p>

      <ul className="flex flex-col gap-3">
        {services.map((s) => {
          const row = rows[s.id];
          return (
            <li key={s.id} className="rounded-2xl border border-line p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={row.checked}
                  onChange={(e) => patch(s.id, { checked: e.target.checked })}
                  className="h-5 w-5 accent-blue-600"
                />
                <span>
                  <span className="block font-semibold text-ink">{s.name}</span>
                  {s.description && <span className="block text-xs text-muted">{s.description}</span>}
                </span>
              </label>

              {row.checked && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-semibold text-ink">Starting price (₹)</span>
                    <input
                      type="number"
                      min={50}
                      max={100000}
                      placeholder="400"
                      value={row.price}
                      onChange={(e) => patch(s.id, { price: e.target.value })}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-semibold text-ink">Usual job length</span>
                    <select
                      value={row.duration}
                      onChange={(e) => patch(s.id, { duration: Number(e.target.value) })}
                      className={inputClass}
                    >
                      {DURATIONS.map((d) => (
                        <option key={d} value={d}>{durationLabel(d)}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {saved && <p className={okBox}>Services saved.</p>}

      <div>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save services"}
        </button>
      </div>
    </form>
  );
}