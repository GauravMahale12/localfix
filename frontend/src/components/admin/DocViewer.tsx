"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api, ApiError } from "@/lib/api";

export default function DocViewer({
  providerId,
  docKey,
  mimeType,
  title,
  onClose,
}: {
  providerId: string;
  docKey: "id_proof" | "profile_photo";
  mimeType: string;
  title: string;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ url: string }>(`/api/admin/providers/${providerId}/documents/${docKey}/url`)
      .then((d) => {
        if (!cancelled) setUrl(d.url);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : "Could not open the document");
      });
    return () => {
      cancelled = true;
    };
  }, [providerId, docKey]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-3xl bg-surface text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-muted hover:bg-blue-50 dark:hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center gap-3 overflow-auto p-5">
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          ) : !url ? (
            <div className="h-64 w-full animate-pulse rounded-2xl bg-blue-50/70 dark:bg-white/5" />
          ) : mimeType.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={title} className="max-h-[65vh] w-auto max-w-full rounded-xl object-contain" />
          ) : (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Open the PDF in a new tab
            </a>
          )}
          <p className="text-xs text-muted">
            This private link stops working after 5 minutes. Close and reopen to get a new one.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}