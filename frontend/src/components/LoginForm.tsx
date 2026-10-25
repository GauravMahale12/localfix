"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth, type User } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { homeFor, safeNext } from "@/lib/routes";

type Role = "CUSTOMER" | "PROVIDER";
type Step = "identify" | "verify";

const RESEND_SECONDS = 60;

const ROLES: { value: Role; title: string; text: string }[] = [
  { value: "CUSTOMER", title: "Book services", text: "Find and book providers" },
  { value: "PROVIDER", title: "Offer services", text: "Get booking requests" },
];

const inputClass =
  "w-full rounded-xl border border-line bg-surface px-4 py-3 text-[15px] text-ink outline-none placeholder:text-muted focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

const primaryButton =
  "flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60";

function messageOf(e: unknown) {
  return e instanceof ApiError ? e.message : "Something went wrong. Please try again";
}

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, login } = useAuth();

  const [step, setStep] = useState<Step>("identify");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>(params.get("role") === "provider" ? "PROVIDER" : "CUSTOMER");
  const [isNewUser, setIsNewUser] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  
   // Already logged in: go to your own home
   useEffect(() => {
    if (user) router.replace(safeNext(params.get("next")) ?? homeFor(user.role));
  }, [user, router, params]);

  // Resend countdown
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
      const res = await api<{ sent: boolean; isNewUser: boolean }>("/api/auth/otp/request", {
        body: { identifier: identifier.trim() },
        auth: false,
      });
      setIsNewUser(res.isNewUser);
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
      await api("/api/auth/otp/request", { body: { identifier: identifier.trim() }, auth: false });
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

    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code");
      return;
    }
    if (isNewUser && name.trim().length < 2) {
      setError("Please enter your name");
      return;
    }

    setBusy(true);
    try {
      const res = await api<{ user: User; token: string }>("/api/auth/otp/verify", {
        body: {
          identifier: identifier.trim(),
          code,
          ...(isNewUser ? { name: name.trim(), role } : {}),
        },
        auth: false,
      });
      login(res.token, res.user);
      
      
      router.replace(safeNext(params.get("next")) ?? homeFor(res.user.role));
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  function changeIdentifier() {
    setStep("identify");
    setError(null);
    setCode("");
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-blue-900/10 sm:p-8">
      {step === "identify" ? (
        <form onSubmit={sendCode} className="flex flex-col gap-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">Log in or sign up</h1>
            <p className="mt-1 text-sm text-muted">
              Enter your email or mobile number. We&apos;ll send a 6-digit code. No password needed.
            </p>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">Email or mobile number</span>
            <input
              type="text"
              inputMode="email"
              autoComplete="username"
              placeholder="you@example.com or 9876543210"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className={inputClass}
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy || identifier.trim().length < 3} className={primaryButton}>
            {busy ? "Sending code…" : "Continue"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">Enter the code</h1>
            <p className="mt-1 text-sm text-muted">
              We sent a 6-digit code to <strong className="text-ink">{identifier.trim()}</strong>.{" "}
              <button
                type="button"
                onClick={changeIdentifier}
                className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Change
              </button>
            </p>
          </div>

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

          {isNewUser && (
            <>
              <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:bg-blue-500/10 dark:text-blue-200">
                Looks like you&apos;re new here. Tell us a little about you.
              </p>

              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-ink">Your name</span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </label>

              <fieldset className="flex flex-col">
                <legend className="mb-1.5 text-sm font-semibold text-ink">I want to</legend>
                <div className="grid grid-cols-2 gap-3">
                  {ROLES.map((r) => (
                    <label key={r.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="role"
                        value={r.value}
                        checked={role === r.value}
                        onChange={() => setRole(r.value)}
                        className="peer sr-only"
                      />
                      <span className="flex h-full flex-col gap-0.5 rounded-xl border border-line bg-surface p-3 peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:ring-2 peer-checked:ring-blue-600/20 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 dark:peer-checked:bg-blue-500/10">
                        <span className="text-sm font-bold text-ink">{r.title}</span>
                        <span className="text-xs text-muted">{r.text}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy || code.length !== 6} className={primaryButton}>
            {busy ? "Please wait…" : isNewUser ? "Create account" : "Log in"}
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