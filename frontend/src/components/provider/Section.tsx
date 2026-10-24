"use client";

import { useState, type ReactNode } from "react";

export default function Section({
  number,
  title,
  summary,
  done,
  locked = false,
  lockedText,
  defaultOpen = false,
  children,
}: {
  number: number;
  title: string;
  summary: string;
  done: boolean;
  locked?: boolean;
  lockedText?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen && !locked);
  const shown = open && !locked;

  return (
    <section className="rounded-3xl border border-line bg-surface">
      <button
        type="button"
        onClick={() => !locked && setOpen((o) => !o)}
        aria-expanded={shown}
        disabled={locked}
        className="flex w-full items-center gap-3 p-5 text-left disabled:cursor-not-allowed"
      >
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
            done ? "bg-green-500 text-white" : "border-2 border-line text-muted"
          }`}
        >
          {done ? "✓" : number}
        </span>
        <span className="flex-1">
          <span className="block font-bold text-ink">{title}</span>
          <span className="block text-sm text-muted">{locked && lockedText ? lockedText : summary}</span>
        </span>
        {!locked && (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`text-muted transition-transform ${shown ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>
      {shown && <div className="border-t border-line p-5">{children}</div>}
    </section>
  );
}