"use client";

import { useState } from "react";
import { apiUpload, ApiError } from "@/lib/api";
import type { Profile } from "./types";
import { errorBox, okBox } from "./ui";

const MAX_BYTES = 5 * 1024 * 1024;

const DOCS = [
  {
    key: "id_proof",
    type: "ID_PROOF",
    label: "Government photo ID",
    help: "Aadhaar, driving licence, voter ID or similar. JPG, PNG or PDF, up to 5 MB. Only our review team can open it.",
    accept: "image/jpeg,image/png,application/pdf",
    allowed: ["image/jpeg", "image/png", "application/pdf"],
  },
  {
    key: "profile_photo",
    type: "PROFILE_PHOTO",
    label: "Profile photo",
    help: "A clear photo of your face, so customers know who is arriving. JPG or PNG, up to 5 MB.",
    accept: "image/jpeg,image/png",
    allowed: ["image/jpeg", "image/png"],
  },
] as const;

function DocRow({
  doc,
  existing,
  editable,
  onSaved,
}: {
  doc: (typeof DOCS)[number];
  existing: Profile["documents"][number] | undefined;
  editable: boolean;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setDone(false);
    if (!(doc.allowed as readonly string[]).includes(file.type)) {
      return setError(doc.key === "id_proof" ? "Choose a JPG, PNG or PDF file" : "Choose a JPG or PNG image");
    }
    if (file.size > MAX_BYTES) return setError("This file is larger than 5 MB");

    const form = new FormData();
    form.append("file", file);
    setBusy(true);
    try {
      await apiUpload(`/api/providers/me/documents/${doc.key}`, form);
      setDone(true);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed. Please try again");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-ink">{doc.label}</p>
          <p className="text-sm text-muted">{doc.help}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            existing
              ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
              : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
          }`}
        >
          {existing ? "Uploaded" : "Missing"}
        </span>
      </div>

      {existing && (
        <p className="text-xs text-muted">
          {existing.mimeType.replace("image/", "").replace("application/", "").toUpperCase()} ·{" "}
          {(existing.sizeBytes / 1024 / 1024).toFixed(1)} MB
        </p>
      )}

      {editable ? (
        <label className="inline-flex w-fit cursor-pointer items-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300">
          {busy ? "Uploading…" : existing ? "Replace file" : "Choose file"}
          <input type="file" accept={doc.accept} onChange={onPick} disabled={busy} className="sr-only" />
        </label>
      ) : (
        <p className="text-xs text-muted">Documents cannot be changed while under review or after verification.</p>
      )}

      {error && <p role="alert" className={errorBox}>{error}</p>}
      {done && <p className={okBox}>Uploaded.</p>}
    </li>
  );
}

export default function DocumentsForm({
  profile,
  editable,
  onSaved,
}: {
  profile: Profile;
  editable: boolean;
  onSaved: () => void;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {DOCS.map((d) => (
        <DocRow
          key={d.key}
          doc={d}
          existing={profile.documents.find((x) => x.type === d.type)}
          editable={editable}
          onSaved={onSaved}
        />
      ))}
    </ul>
  );
}