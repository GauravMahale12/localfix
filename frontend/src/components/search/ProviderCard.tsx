import Link from "next/link";
import Stars from "@/components/Stars";
import { formatDate, formatINR, formatTime } from "@/lib/format";
import { durationLabel } from "@/lib/time";
import type { ProviderResult } from "@/lib/types";

export default function ProviderCard({
  p,
  service,
  addressId,
  showScore,
  isBest,
}: {
  p: ProviderResult;
  service: string;
  addressId: string;
  showScore: boolean;
  isBest: boolean;
}) {
  const href = `/providers/${p.providerId}?service=${encodeURIComponent(service)}&address=${addressId}`;
  const chip = "rounded-lg bg-blue-50/70 px-2.5 py-1 text-xs font-semibold text-ink dark:bg-white/10";

  return (
    <Link
      href={href}
      className="group flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:flex-row sm:items-center"
    >
      <span
        aria-hidden="true"
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-extrabold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
      >
        {p.name.trim()[0]?.toUpperCase() ?? "?"}
      </span>

      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-bold text-ink">{p.name}</h3>
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-500/20 dark:text-green-300">
            ✓ ID verified
          </span>
          {showScore && isBest && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              Best match
            </span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-muted">
          {p.experienceYears > 0 ? `${p.experienceYears} yrs experience` : "New provider"} · {p.city}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Stars value={p.avgRating} count={p.reviewCount} />
          <span className={chip}>{p.distanceKm} km away</span>
          <span className={chip}>About {durationLabel(p.durationMinutes)}</span>
          {showScore && <span className={chip}>{p.score}% match</span>}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <div className="sm:text-right">
          <p className="text-xs text-muted">Starting from</p>
          <p className="text-2xl font-extrabold text-ink">{formatINR(p.startingPrice)}</p>
          <p className="mt-1 text-xs text-muted">
            Next free: <span className="font-semibold text-blue-600 dark:text-blue-400">{formatDate(p.nextSlot)}, {formatTime(p.nextSlot)}</span>
          </p>
        </div>
        <span className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white group-hover:bg-blue-700">
          View &amp; book
        </span>
      </div>
    </Link>
  );
}