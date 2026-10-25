"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";

export default function ReviewForm({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (rating < 1) return setError("Choose a star rating");
    setError(null);
    setBusy(true);
    try {
      await api("/api/reviews", {
        body: { bookingId, rating, ...(comment.trim() ? { comment: comment.trim() } : {}) },
      });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save your review");
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
      >
        ★ Rate this job
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line p-4">
      <p className="text-sm font-semibold text-ink">How was the service?</p>
      <div role="group" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            aria-pressed={rating === n}
            onClick={() => setRating(n)}
            className={`text-3xl leading-none ${n <= rating ? "text-amber-500" : "text-slate-300 dark:text-slate-600"}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        rows={2}
        maxLength={500}
        placeholder="Write a short comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
      />
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Submit review"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl border border-line px-5 py-2 text-sm font-semibold text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
        >
          Not now
        </button>
      </div>
    </div>
  );
}