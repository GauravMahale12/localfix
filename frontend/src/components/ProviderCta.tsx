"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export default function ProviderCta() {
  const { user, loading } = useAuth();
  const button = "rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700";

  if (loading) return <span className="block h-12 w-44" aria-hidden="true" />;

  if (!user) {
    return (
      <Link href="/login?role=provider" className={button}>
        Become a provider
      </Link>
    );
  }

  if (user.role === "PROVIDER") {
    return (
      <Link href="/provider" className={button}>
        Open provider dashboard
      </Link>
    );
  }

  return (
    <p className="max-w-xs rounded-xl bg-white/70 px-4 py-3 text-sm text-ink dark:bg-white/10">
      You&apos;re signed in as {user.role === "ADMIN" ? "an admin" : "a customer"}. To offer services, log out and sign
      up with a different email as a provider.
    </p>
  );
}