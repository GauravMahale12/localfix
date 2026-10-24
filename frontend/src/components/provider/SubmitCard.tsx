"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Profile } from "./types";
import { errorBox, primaryButton } from "./ui";

export default function SubmitCard({ profile, onSubmitted }: { profile: Profile; onSubmitted: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing: string[] = [];
  if (profile.services.length === 0) missing.push("at least one service with a starting price");
  if (profile.availability.length === 0) missing.push("your weekly working hours");
  if (!profile.documents.some((d) => d.type === "ID_PROOF")) missing.push("your government photo ID");
  if (!profile.documents.some((d) => d.type === "PROFILE_PHOTO")) missing.push("your profile photo");

  const status = profile.verificationStatus;
  const canSubmit = (status === "PENDING" || status === "REJECTED") && missing.length === 0;

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      await api("/api/providers/me/submit", { method: "POST", body: {} });
      onSubmitted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit. Please try again");
    } finally {
      setBusy(false);
    }
  }

  if (status === "DOCUMENTS_SUBMITTED") {
    return <p className="text-sm text-muted">Submitted. Our team is reviewing your profile and documents.</p>;
  }
  if (status === "VERIFIED") {
    return <p className="text-sm text-muted">You are verified. Customers can book you.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {missing.length > 0 ? (
        <div>
          <p className="text-sm font-semibold text-ink">Before you can submit, add:</p>
          <ul className="mt-2 list-disc pl-5 text-sm text-muted">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted">Everything is ready. Once submitted, you cannot change your documents during review.</p>
      )}

      {error && <p role="alert" className={errorBox}>{error}</p>}

      <div>
        <button type="button" onClick={submit} disabled={!canSubmit || busy} className={primaryButton}>
          {busy ? "Submitting…" : status === "REJECTED" ? "Submit again" : "Submit for review"}
        </button>
      </div>
    </div>
  );
}