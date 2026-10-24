"use client";

import { useState } from "react";
import LocationPicker, { type PickedLocation } from "@/components/LocationPicker";
import { api, ApiError } from "@/lib/api";
import type { Profile } from "./types";
import { errorBox, inputClass, okBox, primaryButton } from "./ui";

export default function ProfileForm({ profile, onSaved }: { profile: Profile | null; onSaved: () => void }) {
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [years, setYears] = useState(String(profile?.experienceYears ?? 0));
  const [city, setCity] = useState(profile?.city ?? "Nashik");
  const [pincode, setPincode] = useState(profile?.pincode ?? "");
  const [radius, setRadius] = useState(profile?.serviceRadiusKm ?? 10);
  const [loc, setLoc] = useState<PickedLocation | null>(
    profile ? { latitude: profile.latitude, longitude: profile.longitude, source: "PIN_DROP" } : null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    const yearsNum = Number(years);
    if (!loc) return setError("Set your location on the map first");
    if (city.trim().length < 2) return setError("Enter your city");
    if (pincode && !/^\d{6}$/.test(pincode)) return setError("Pincode must be 6 digits");
    if (!Number.isInteger(yearsNum) || yearsNum < 0 || yearsNum > 60) return setError("Experience must be between 0 and 60 years");

    setBusy(true);
    try {
      await api("/api/providers/me/profile", {
        method: "PUT",
        body: {
          ...(bio.trim() ? { bio: bio.trim() } : {}),
          experienceYears: yearsNum,
          city: city.trim(),
          ...(pincode ? { pincode } : {}),
          latitude: loc.latitude,
          longitude: loc.longitude,
          locationSource: loc.source,
          ...(loc.accuracyM !== undefined ? { locationAccuracyM: loc.accuracyM } : {}),
          serviceRadiusKm: radius,
        },
      });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save. Please try again");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink">About you (optional)</span>
        <textarea
          rows={3}
          maxLength={500}
          placeholder="Tell customers about your work and experience"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className={inputClass}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">Years of experience</span>
          <input type="number" min={0} max={60} value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">City</span>
          <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">Pincode (optional)</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="422001"
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
            className={inputClass}
          />
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-ink">Your base location</span>
        <LocationPicker
          initial={profile ? { latitude: profile.latitude, longitude: profile.longitude } : null}
          onChange={setLoc}
        />
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="flex items-center justify-between text-sm font-semibold text-ink">
          How far will you travel?
          <span className="text-blue-600 dark:text-blue-400">{radius} km</span>
        </span>
        <input
          type="range"
          min={1}
          max={30}
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          className="w-full accent-blue-600"
        />
      </label>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {saved && <p className={okBox}>Profile saved.</p>}

      <div>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}