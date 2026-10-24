"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { timeOptions, to12h } from "@/lib/time";
import type { Profile } from "./types";
import { errorBox, inputClass, okBox, primaryButton } from "./ui";

// Monday first. The API uses 0 = Sunday ... 6 = Saturday
const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
];

type Row = { on: boolean; start: string; end: string };
const OPTIONS = timeOptions();

export default function HoursForm({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const [rows, setRows] = useState<Record<number, Row>>(() => {
    const hasSaved = profile.availability.length > 0;
    const out: Record<number, Row> = {};
    for (const d of DAYS) {
      const mine = profile.availability.find((a) => a.dayOfWeek === d.value);
      out[d.value] = mine
        ? { on: true, start: mine.startTime, end: mine.endTime }
        : { on: !hasSaved && d.value !== 0, start: "09:00", end: "18:00" };
    }
    return out;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function patch(day: number, change: Partial<Row>) {
    setRows((r) => ({ ...r, [day]: { ...r[day], ...change } }));
    setSaved(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const hours = [];
    for (const d of DAYS) {
      const r = rows[d.value];
      if (!r.on) continue;
      if (r.end <= r.start) return setError(`${d.label}: the end time must be after the start time`);
      hours.push({ dayOfWeek: d.value, startTime: r.start, endTime: r.end });
    }
    if (hours.length === 0) return setError("Choose at least one working day");

    setBusy(true);
    try {
      await api("/api/providers/me/availability", { method: "PUT", body: { hours } });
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
      <p className="text-sm text-muted">Customers can only book you inside these hours.</p>

      <ul className="flex flex-col gap-2">
        {DAYS.map((d) => {
          const r = rows[d.value];
          return (
            <li key={d.value} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line px-4 py-3">
              <label className="flex w-36 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={r.on}
                  onChange={(e) => patch(d.value, { on: e.target.checked })}
                  className="h-5 w-5 accent-blue-600"
                />
                <span className="font-semibold text-ink">{d.label}</span>
              </label>

              {r.on ? (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <select aria-label={`${d.label} start time`} value={r.start} onChange={(e) => patch(d.value, { start: e.target.value })} className={`${inputClass} w-auto`}>
                    {OPTIONS.map((t) => (
                      <option key={t} value={t}>{to12h(t)}</option>
                    ))}
                  </select>
                  <span className="text-muted">to</span>
                  <select aria-label={`${d.label} end time`} value={r.end} onChange={(e) => patch(d.value, { end: e.target.value })} className={`${inputClass} w-auto`}>
                    {OPTIONS.map((t) => (
                      <option key={t} value={t}>{to12h(t)}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="text-sm text-muted">Day off</span>
              )}
            </li>
          );
        })}
      </ul>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {saved && <p className={okBox}>Working hours saved.</p>}

      <div>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save working hours"}
        </button>
      </div>
    </form>
  );
}