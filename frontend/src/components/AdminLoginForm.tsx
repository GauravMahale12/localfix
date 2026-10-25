"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth, type User } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import Link from "next/link";

const RESEND_SECONDS = 60;

const inputClass =
  "w-full rounded-xl border border-line bg-surface px-4 py-3 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

const primaryButton =
  "flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60";

const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again");

export default function AdminLoginForm() {
  const router = useRouter();
  const { user, loading, login, logout } = useAuth();

  const [step, setStep] = useState<"identify" | "verify">("identify");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Already an admin: go straight in
  useEffect(() => {
    if (user?.role === "ADMIN") router.replace("/admin");
  }, [user, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api("/api/auth/admin/otp/request", { body: { identifier: identifier.trim() }, auth: false });
      setCode("");
      setCooldown(RESEND_SECONDS);
      setStep("verify");
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    setBusy(true);
    try {
      await api("/api/auth/admin/otp/request", { body: { identifier: identifier.trim() }, auth: false });
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code");

    setBusy(true);
    try {
      const res = await api<{ user: User; token: string }>("/api/auth/admin/otp/verify", {
        body: { identifier: identifier.trim(), code },
        auth: false,
      });
      login(res.token, res.user);
      router.replace("/admin");
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  if (loading || user?.role === "ADMIN") return <div className="h-72 w-full max-w-md animate-pulse rounded-3xl bg-surface/70" />;

  // Signed in as someone else: explain, instead of silently mixing accounts
  if (user) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 text-center shadow-xl shadow-blue-900/10 sm:p-8">
        <h1 className="text-xl font-extrabold text-ink">You are signed in as {user.role === "PROVIDER" ? "a provider" : "a customer"}</h1>
        <p className="mt-2 text-sm text-muted">Log out first, then sign in with an admin account.</p>
        <button type="button" onClick={logout} className={`${primaryButton} mt-5`}>
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-blue-900/10 sm:p-8">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Admin sign in</h1>
          <p className="text-xs text-muted">LocalFix administrators only</p>
        </div>
      </div>

      {step === "identify" ? (
        <form onSubmit={sendCode} className="flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">Admin email or mobile number</span>
            <input
              type="text"
              inputMode="email"
              autoComplete="username"
              placeholder="admin@example.com"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className={inputClass}
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>
          )}

          <button type="submit" disabled={busy || identifier.trim().length < 3} className={primaryButton}>
            {busy ? "Sending code…" : "Send code"}
          </button>

          <p className="text-center text-sm text-muted">
            Not an admin?{" "}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
              Customer or provider login
            </Link>
          </p>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-5">
          <p className="text-sm text-muted">
            If <strong className="text-ink">{identifier.trim()}</strong> is an admin account, a 6-digit code is on its way.{" "}
            <button
              type="button"
              onClick={() => {
                setStep("identify");
                setError(null);
                setCode("");
              }}
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Change
            </button>
          </p>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">Verification code</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={`${inputClass} text-center text-2xl font-bold tracking-[0.5em]`}
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>
          )}

          <button type="submit" disabled={busy || code.length !== 6} className={primaryButton}>
            {busy ? "Please wait…" : "Sign in"}
          </button>

          <p className="text-center text-sm text-muted">
            {cooldown > 0 ? (
              <>Resend code in {cooldown}s</>
            ) : (
              <button
                type="button"
                onClick={resend}
                disabled={busy}
                className="font-semibold text-blue-600 hover:underline disabled:opacity-60 dark:text-blue-400"
              >
                Resend code
              </button>
            )}
          </p>
        </form>
      )}
    </div>
  );
}