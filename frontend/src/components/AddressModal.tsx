"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import LocationPicker, { type PickedLocation } from "@/components/LocationPicker";
import { api, ApiError } from "@/lib/api";
import type { Address } from "@/lib/types";

const LABELS = ["Home", "Work", "Other"];

const inputClass =
  "w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

export default function AddressModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (address: Address) => void;
}) {
  const [label, setLabel] = useState("Home");
  const [line1, setLine1] = useState("");
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("Nashik");
  const [loc, setLoc] = useState<PickedLocation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (line1.trim().length < 5) return setError("Enter your flat, building and street (at least 5 characters)");
    if (city.trim().length < 2) return setError("Enter your city");
    if (!/^\d{6}$/.test(pincode)) return setError("Pincode must be 6 digits");
    if (!loc) return setError("Choose your location on the map");

    setBusy(true);
    try {
      const data = await api<{ address: Address }>("/api/customers/me/addresses", {
        body: {
          label,
          line1: line1.trim(),
          city: city.trim(),
          state: "Maharashtra",
          pincode,
          latitude: loc.latitude,
          longitude: loc.longitude,
          locationSource: loc.source,
          ...(loc.accuracyM !== undefined ? { locationAccuracyM: loc.accuracyM } : {}),
        },
      });
      onSaved(data.address);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the address. Please try again");
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add address"
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-surface text-ink shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">Add address</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-muted hover:bg-blue-50 dark:hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <form onSubmit={save} className="flex flex-col gap-5 overflow-y-auto p-5">
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Save as</legend>
            <div className="flex gap-2">
              {LABELS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLabel(l)}
                  aria-pressed={label === l}
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                    label === l
                      ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                      : "border-line text-muted hover:bg-blue-50/60 dark:hover:bg-white/5"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Flat, building and street</span>
            <textarea
              rows={2}
              maxLength={200}
              placeholder="e.g. Flat 4, Shree Apartments, College Road"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              className={inputClass}
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">City</span>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Pincode</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="422005"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Exact location on the map</span>
            <LocationPicker initial={null} onChange={setLoc} />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex h-12 items-center justify-center rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save address"}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}