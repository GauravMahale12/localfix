"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import ServiceIcon from "@/components/ServiceIcon";
import { SERVICES } from "@/lib/services";

export default function SearchBar() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = SERVICES.find((s) => s.slug === value);

  // Close the list when the user clicks anywhere else
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function toggle() {
    setActive(Math.max(0, SERVICES.findIndex((s) => s.slug === value)));
    setOpen((o) => !o);
  }

  function choose(slug: string) {
    setValue(slug);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) toggle();
      else setActive((i) => (i + 1) % SERVICES.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) toggle();
      else setActive((i) => (i - 1 + SERVICES.length) % SERVICES.length);
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(SERVICES[active].slug);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(value ? `/search?service=${value}` : "/search");
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex w-full max-w-xl flex-col gap-2 rounded-3xl bg-surface p-2 shadow-xl shadow-blue-900/10 sm:flex-row sm:items-center sm:rounded-full"
    >
      <div ref={wrapRef} className="relative flex-1">
        <button
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open ? `${listId}-${active}` : undefined}
          onClick={toggle}
          onKeyDown={onKeyDown}
          className="flex w-full items-center gap-3 rounded-full px-4 py-3 text-left text-[15px] hover:bg-blue-50/60 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/5"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className={`flex-1 truncate ${selected ? "font-semibold text-ink" : "text-muted"}`}>
            {selected ? selected.name : "Select service"}
          </span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#64748b"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Services"
            className="absolute left-0 top-full z-30 mt-3 w-72 max-w-[calc(100vw-3rem)] rounded-2xl border border-line bg-surface p-2 shadow-2xl shadow-slate-900/15"
          >
            {SERVICES.map((s, i) => (
              <li
                key={s.slug}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={s.slug === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(s.slug)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${i === active ? "bg-blue-50 dark:bg-white/10" : ""}`}
              >
                <ServiceIcon slug={s.slug} size="sm" />
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-ink">{s.name}</span>
                  <span className="block text-xs text-muted">{s.blurb}</span>
                </span>
                {s.slug === value && (
                  <svg className="text-blue-600 dark:text-blue-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12 4 4 10-10" />
                  </svg>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-1 items-center gap-3 whitespace-nowrap border-line px-4 py-3 text-[15px] text-muted sm:border-l">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </svg>
        Location: Nashik
      </div>

      <button
        type="submit"
        aria-label="Search providers"
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-blue-600 px-6 font-semibold text-white hover:bg-blue-700"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="sm:hidden">Search</span>
      </button>
    </form>
  );
}