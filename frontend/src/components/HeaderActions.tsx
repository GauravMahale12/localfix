"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

const ROLE_LABEL = { CUSTOMER: "Customer", PROVIDER: "Provider", ADMIN: "Admin" } as const;

export default function HeaderActions() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Reserve the space while checking the session, so the header does not jump
  if (loading) return <span className="h-9 w-20 sm:w-32" aria-hidden="true" />;

  if (!user) {
    return (
      <Link href="/login" className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700">
        <span className="sm:hidden">Log in</span>
        <span className="hidden sm:inline">Log in / Sign up</span>
      </Link>
    );
  }

  const initial = user.name.trim()[0]?.toUpperCase() ?? "?";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-white/70 py-1 pl-1 pr-3 shadow-sm hover:bg-white focus-visible:outline-2 focus-visible:outline-blue-600 dark:bg-white/10 dark:hover:bg-white/15"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
          {initial}
        </span>
        <span className="hidden max-w-28 truncate text-sm font-semibold text-ink sm:block">
          {user.name.split(" ")[0]}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-2xl shadow-slate-900/15"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email ?? user.phone}</p>
            <span className="mt-2 inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              {ROLE_LABEL[user.role]}
            </span>
          </div>

          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-blue-50 dark:hover:bg-white/10"
            >
              Admin dashboard
            </Link>
          )}

          {user.role === "CUSTOMER" && (
            <Link
              href="/bookings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-blue-50 dark:hover:bg-white/10"
            >
              My bookings
            </Link>
          )}

{user.role === "PROVIDER" && (
            <>
              <Link
                href="/provider/bookings"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-blue-50 dark:hover:bg-white/10"
              >
                Booking requests
              </Link>
              <Link
                href="/provider"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-blue-50 dark:hover:bg-white/10"
              >
                Provider dashboard
              </Link>
            </>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              logout();
            }}
            className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}