"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Circle, Map as LeafletMap } from "leaflet";
import { distanceKm, inLaunchArea, LAUNCH } from "@/lib/launch";

export type PickedLocation = {
  latitude: number;
  longitude: number;
  source: "GPS" | "PIN_DROP" | "SEARCH";
  accuracyM?: number;
};

type Leaflet = typeof import("leaflet");
type Anchor = { lat: number; lng: number; source: "GPS" | "SEARCH"; accuracy?: number };
type Note = { tone: "warn" | "error"; text: string } | null;
type Result = { label: string; lat: number; lng: number };

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const PIN_HTML = `<svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg"><path d="M16 0C7.2 0 0 7 0 15.6 0 27 16 40 16 40s16-13 16-24.4C32 7 24.8 0 16 0z" fill="#2563eb"/><circle cx="16" cy="15" r="6" fill="#fff"/></svg>`;
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function ensureCss() {
  if (document.getElementById("leaflet-css")) return;
  const link = document.createElement("link");
  link.id = "leaflet-css";
  link.rel = "stylesheet";
  link.href = "/leaflet.css";
  document.head.appendChild(link);
}

function addTiles(L: Leaflet, map: LeafletMap) {
  L.tileLayer(TILES, { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
}

/* ---------------- Full-screen map ---------------- */

function MapModal({
  start,
  onClose,
  onConfirm,
}: {
  start: { lat: number; lng: number; zoom: number };
  onClose: () => void;
  onConfirm: (loc: PickedLocation) => void;
}) {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<Leaflet | null>(null);
  const accuracyRef = useRef<Circle | null>(null);
  const anchorRef = useRef<Anchor | null>(null);
  const startRef = useRef(start);

  const [center, setCenter] = useState({ lat: start.lat, lng: start.lng });
  const [note, setNote] = useState<Note>(null);
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [searching, setSearching] = useState(false);

  const inside = inLaunchArea(center.lat, center.lng);

  // Lock page scroll and close on Escape
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Create the map once
  useEffect(() => {
    let cancelled = false;
    ensureCss();

    async function init() {
      const L = await import("leaflet");
      if (cancelled || !mapEl.current) return;
      const s = startRef.current;

      const map = L.map(mapEl.current, { center: [s.lat, s.lng], zoom: s.zoom, zoomControl: false });
      addTiles(L, map);
      L.circle([LAUNCH.lat, LAUNCH.lng], {
        radius: LAUNCH.radiusKm * 1000,
        color: "#2563eb",
        weight: 1,
        fillOpacity: 0.05,
        interactive: false,
      }).addTo(map);

      const sync = () => {
        const c = map.getCenter();
        setCenter({ lat: c.lat, lng: c.lng });
      };
      map.on("moveend", sync);
      sync();

      leafletRef.current = L;
      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 150);
    }

    void init();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      accuracyRef.current = null;
    };
  }, []);

  function clearAccuracy() {
    accuracyRef.current?.remove();
    accuracyRef.current = null;
  }

  function locate() {
    if (!navigator.geolocation) {
      setNote({ tone: "warn", text: "Your browser cannot share its location. Move the map by hand." });
      return;
    }
    setNote(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude, accuracy } = pos.coords;
        const map = mapRef.current;
        const L = leafletRef.current;
        if (!map || !L) return;

        anchorRef.current = { lat: latitude, lng: longitude, source: "GPS", accuracy: Math.round(accuracy) };
        clearAccuracy();
        accuracyRef.current = L.circle([latitude, longitude], {
          radius: accuracy,
          color: "#2563eb",
          weight: 1,
          fillOpacity: 0.12,
          interactive: false,
        }).addTo(map);
        map.setView([latitude, longitude], accuracy > 300 ? 15 : 17);

        if (accuracy > 100) {
          setNote({
            tone: "warn",
            text: `Your device is only sure within about ${Math.round(accuracy)} m (the circle). Move the map so the pin is on your exact spot.`,
          });
        }
      },
      () => {
        setLocating(false);
        setNote({
          tone: "warn",
          text: "Could not get your location. Allow location access for this site, or search and move the map by hand.",
        });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function search() {
    const q = query.trim();
    if (q.length < 3 || searching) return;

    setSearching(true);
    setResults(null);
    setNote(null);
    try {
      const d = 0.35; // search only around the launch area
      const params = new URLSearchParams({
        q,
        format: "jsonv2",
        limit: "6",
        countrycodes: "in",
        "accept-language": "en",
        viewbox: `${LAUNCH.lng - d},${LAUNCH.lat + d},${LAUNCH.lng + d},${LAUNCH.lat - d}`,
        bounded: "1",
      });
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);
      if (!res.ok) throw new Error("search failed");
      const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
      setResults(
        data.map((r) => ({
          label: r.display_name.split(",").slice(0, 3).join(","),
          lat: Number(r.lat),
          lng: Number(r.lon),
        }))
      );
    } catch {
      setNote({ tone: "warn", text: "Search is not available right now. Move the map by hand instead." });
    } finally {
      setSearching(false);
    }
  }

  function goTo(r: Result) {
    anchorRef.current = { lat: r.lat, lng: r.lng, source: "SEARCH" };
    clearAccuracy();
    mapRef.current?.setView([r.lat, r.lng], 17);
    setResults(null);
    setNote(null);
  }

  function confirm() {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    if (!inLaunchArea(c.lat, c.lng)) return;

    // The source is GPS or SEARCH only if the user left the pin where that tool put it
    const a = anchorRef.current;
    let source: PickedLocation["source"] = "PIN_DROP";
    let accuracyM: number | undefined;
    if (a && distanceKm(c.lat, c.lng, a.lat, a.lng) < 0.02) {
      if (a.source === "SEARCH") source = "SEARCH";
      else if ((a.accuracy ?? 0) <= 500) {
        source = "GPS";
        accuracyM = a.accuracy;
      }
    }
    onConfirm({ latitude: round6(c.lat), longitude: round6(c.lng), source, accuracyM });
  }

  const zoomBtn =
    "flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-xl font-bold text-ink shadow-lg hover:bg-blue-50 dark:hover:bg-white/10";

  return (
    <div role="dialog" aria-modal="true" aria-label="Choose your location" className="fixed inset-0 z-60 flex flex-col bg-surface text-ink">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-lg font-bold text-ink">Choose your location</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close map"
          className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-muted hover:bg-blue-50 dark:hover:bg-white/10"
        >
          ✕
        </button>
      </div>

      <div className="relative flex-1">
        <div ref={mapEl} className="absolute inset-0 isolate" />

        {/* Fixed centre pin: the map moves underneath it */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full">
          <svg width="40" height="50" viewBox="0 0 32 40" aria-hidden="true" className="drop-shadow-lg">
            <path d="M16 0C7.2 0 0 7 0 15.6 0 27 16 40 16 40s16-13 16-24.4C32 7 24.8 0 16 0z" fill="#2563eb" />
            <circle cx="16" cy="15" r="6" fill="#fff" />
          </svg>
        </div>

        {/* Search: not a form, so Enter and the button call search() directly */}
        <div className="absolute left-3 right-3 top-3 z-20 mx-auto max-w-xl">
          <div className="flex gap-2 rounded-2xl bg-surface p-2 shadow-xl">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void search();
                }
              }}
              placeholder="Search area or landmark, e.g. College Road"
              aria-label="Search area or landmark"
              className="min-w-0 flex-1 rounded-xl bg-transparent px-3 py-2 text-[15px] text-ink outline-none placeholder:text-muted"
            />
            <button
              type="button"
              onClick={() => void search()}
              disabled={searching || query.trim().length < 3}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {searching ? "…" : "Search"}
            </button>
          </div>

          {results && (
            <ul className="mt-2 max-h-60 overflow-auto rounded-2xl border border-line bg-surface p-1 shadow-xl">
              {results.length === 0 ? (
                <li className="px-3 py-3 text-sm text-muted">No places found nearby. Try a different name, or move the map.</li>
              ) : (
                results.map((r) => (
                  <li key={`${r.lat},${r.lng}`}>
                    <button
                      type="button"
                      onClick={() => goTo(r)}
                      className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-blue-50 dark:hover:bg-white/10"
                    >
                      {r.label}
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Zoom buttons */}
        <div className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
          <button type="button" aria-label="Zoom in" onClick={() => mapRef.current?.zoomIn()} className={zoomBtn}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => mapRef.current?.zoomOut()} className={zoomBtn}>−</button>
        </div>

        {/* Bottom card */}
        <div className="absolute inset-x-3 bottom-3 z-20 mx-auto flex max-w-xl flex-col gap-3 rounded-2xl bg-surface p-4 shadow-2xl">
          {note && (
            <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
              {note.text}
            </p>
          )}
          {!inside && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              This spot is outside our {LAUNCH.name} service area. Move the map so the pin is inside the blue circle.
            </p>
          )}
          <p className="text-xs text-muted">
            Move the map so the pin is on your exact spot. {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="flex-1 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
            >
              {locating ? "Locating…" : "Use my current location"}
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={!inside}
              className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Confirm location
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Preview + button shown inside the form ---------------- */

export default function LocationPicker({
  initial,
  onChange,
}: {
  initial?: { latitude: number; longitude: number } | null;
  onChange: (loc: PickedLocation | null) => void;
}) {
  const previewEl = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<PickedLocation | null>(
    initial ? { latitude: initial.latitude, longitude: initial.longitude, source: "PIN_DROP" } : null
  );

  // Small read-only map of the chosen spot
  useEffect(() => {
    if (open || !value) return;
    let cancelled = false;
    let map: LeafletMap | null = null;
    ensureCss();

    async function init() {
      const L = await import("leaflet");
      if (cancelled || !previewEl.current || !value) return;
      map = L.map(previewEl.current, {
        center: [value.latitude, value.longitude],
        zoom: 16,
        zoomControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
        attributionControl: false,
      });
      addTiles(L, map);
      const icon = L.divIcon({ className: "", html: PIN_HTML, iconSize: [32, 40], iconAnchor: [16, 40] });
      L.marker([value.latitude, value.longitude], { icon, interactive: false }).addTo(map);
    }

    void init();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [open, value]);

  const close = useCallback(() => setOpen(false), []);

  function confirmed(loc: PickedLocation) {
    setValue(loc);
    onChange(loc);
    setOpen(false);
  }

  const start = value
    ? { lat: value.latitude, lng: value.longitude, zoom: 16 }
    : { lat: LAUNCH.lat, lng: LAUNCH.lng, zoom: 12 };

  return (
    <div className="flex flex-col gap-3">
      {value ? (
        <div className="relative isolate z-0 overflow-hidden rounded-2xl border border-line">
          <div ref={previewEl} className="h-40 w-full" />
        </div>
      ) : (
        <div className="flex h-28 items-center justify-center rounded-2xl border border-dashed border-line text-sm text-muted">
          No location selected yet
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          {value ? `Selected: ${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}` : "Choose your base location on the map."}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
        >
          {value ? "Change location" : "Choose location on map"}
        </button>
      </div>

      {/* Attached to the page body, outside the profile form */}
      {open && createPortal(<MapModal start={start} onClose={close} onConfirm={confirmed} />, document.body)}
    </div>
  );
}