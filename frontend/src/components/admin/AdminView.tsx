"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import PaymentsPanel from "@/components/admin/PaymentsPanel";
import ProvidersPanel from "@/components/admin/ProvidersPanel";

function Notice({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
      <p className="text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function AdminView() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<"providers" | "payments">("providers");

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-surface/70" />;

  if (!user) {
    return (
      <Notice
        title="Admin log in"
        text="Log in with an admin account to review providers and payments."
        action={
          <Link href="/admin/login" className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
            Log in
          </Link>
        }
      />
    );
  }

  if (user.role !== "ADMIN") return <Notice title="Admins only" text="This area is only for LocalFix administrators." />;

  const tabClass = (active: boolean) =>
    `rounded-full px-5 py-2 text-sm font-semibold ${
      active ? "bg-blue-600 text-white" : "border border-line bg-surface text-ink hover:bg-blue-50/60 dark:hover:bg-white/5"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Admin dashboard</h1>
        <p className="mt-1 text-muted">Review providers and settle payment problems.</p>
      </div>

      <div className="flex gap-2" role="tablist" aria-label="Admin sections">
        <button type="button" role="tab" aria-selected={tab === "providers"} onClick={() => setTab("providers")} className={tabClass(tab === "providers")}>
          Providers
        </button>
        <button type="button" role="tab" aria-selected={tab === "payments"} onClick={() => setTab("payments")} className={tabClass(tab === "payments")}>
          Payments
        </button>
      </div>

      {tab === "providers" ? <ProvidersPanel /> : <PaymentsPanel />}
    </div>
  );
}