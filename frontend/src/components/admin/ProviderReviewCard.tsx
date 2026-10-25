"use client";

import { useState } from "react";
import DocViewer from "@/components/admin/DocViewer";
import { api, ApiError } from "@/lib/api";
import { ADMIN_STATUS, type AdminProvider } from "@/lib/admin";
import { formatDate, formatINR } from "@/lib/format";

type Panel = null | "reject" | "suspend";
type Doc = { key: "id_proof" | "profile_photo"; mime: string; title: string };

const base = "rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60";
const primary = `${base} bg-blue-600 text-white hover:bg-blue-700`;
const outline = `${base} border border-line text-ink hover:bg-blue-50/60 dark:hover:bg-white/5`;
const danger = `${base} border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10`;

export default function ProviderReviewCard({ p, onChanged }: { p: AdminProvider; onChanged: () => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [reason, setReason] = useState("");
  const [viewing, setViewing] = useState<Doc | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = ADMIN_STATUS[p.verificationStatus];
  const idDoc = p.documents.find((d) => d.type === "ID_PROOF");
  const photoDoc = p.documents.find((d) => d.type === "PROFILE_PHOTO");

  async function act(path: string, body: unknown) {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/admin/providers/${p.id}/${path}`, { body });
      setPanel(null);
      setReason("");
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again");
      setBusy(false);
    }
  }

  function withReason(path: "reject" | "suspend") {
    const r = reason.trim();
    if (r.length < 5) return setError("Please write a reason (at least 5 characters)");
    return act(path, { reason: r });
  }

  function open(next: Panel) {
    setError(null);
    setReason("");
    setPanel(next);
  }

  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink">{p.user.name}</h3>
          <p className="text-sm text-muted">
            {p.city}
            {p.pincode ? ` ${p.pincode}` : ""} · {p.experienceYears} yrs experience · updated {formatDate(p.updatedAt)}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}>{status.label}</span>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Email</dt>
          <dd className="break-all font-semibold text-ink">{p.user.email ?? "Not given"}</dd>
        </div>
        <div>
          <dt className="text-muted">Mobile</dt>
          <dd className="font-semibold text-ink">{p.user.phone ?? "Not given"}</dd>
        </div>
        <div>
          <dt className="text-muted">Travels up to</dt>
          <dd className="font-semibold text-ink">{p.serviceRadiusKm} km</dd>
        </div>
        <div>
          <dt className="text-muted">Base location</dt>
          <dd>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Open in Maps ↗
            </a>{" "}
            <span className="text-xs text-muted">
              ({p.locationSource === "GPS" ? "GPS" : p.locationSource === "SEARCH" ? "searched" : "pin on map"})
            </span>
          </dd>
        </div>
      </dl>

      {p.bio && <p className="rounded-xl bg-blue-50/60 px-4 py-2 text-sm text-ink/80 dark:bg-white/5">{p.bio}</p>}

      <div>
        <p className="text-sm font-semibold text-ink">Services</p>
        {p.services.length === 0 ? (
          <p className="text-sm text-muted">None added yet.</p>
        ) : (
          <ul className="mt-1 flex flex-wrap gap-2">
            {p.services.map((s) => (
              <li key={s.service.name} className="rounded-lg bg-blue-50/70 px-3 py-1 text-sm text-ink dark:bg-white/10">
                {s.service.name} · from {formatINR(Number(s.startingPrice))}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!idDoc}
          onClick={() => idDoc && setViewing({ key: "id_proof", mime: idDoc.mimeType, title: `${p.user.name}: photo ID` })}
          className={outline}
        >
          {idDoc ? "View photo ID" : "No photo ID"}
        </button>
        <button
          type="button"
          disabled={!photoDoc}
          onClick={() => photoDoc && setViewing({ key: "profile_photo", mime: photoDoc.mimeType, title: `${p.user.name}: profile photo` })}
          className={outline}
        >
          {photoDoc ? "View profile photo" : "No profile photo"}
        </button>
      </div>

      {p.rejectionReason && (p.verificationStatus === "REJECTED" || p.verificationStatus === "SUSPENDED") && (
        <p className="text-sm text-muted">Reason given: {p.rejectionReason}</p>
      )}

      {p.verificationStatus === "DOCUMENTS_SUBMITTED" && panel === null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => act("verify", {})} disabled={busy} className={primary}>
            {busy ? "Please wait…" : "Verify provider"}
          </button>
          <button type="button" onClick={() => open("reject")} disabled={busy} className={danger}>Reject</button>
        </div>
      )}

      {p.verificationStatus === "VERIFIED" && panel === null && (
        <div>
          <button type="button" onClick={() => open("suspend")} className={danger}>Suspend provider</button>
        </div>
      )}

      {panel && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">
              {panel === "reject" ? "Why is this being rejected? The provider will see it." : "Why is this provider being suspended?"}
            </span>
            <input
              type="text"
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={panel === "reject" ? "e.g. The ID photo is blurry, please upload it again" : "e.g. Repeated complaints"}
              className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
            />
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={() => withReason(panel)} disabled={busy} className={danger}>
              {busy ? "Please wait…" : panel === "reject" ? "Reject application" : "Suspend provider"}
            </button>
            <button type="button" onClick={() => setPanel(null)} className={outline}>Back</button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      {viewing && (
        <DocViewer
          providerId={p.id}
          docKey={viewing.key}
          mimeType={viewing.mime}
          title={viewing.title}
          onClose={() => setViewing(null)}
        />
      )}
    </article>
  );
}