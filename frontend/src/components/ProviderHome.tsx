"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import DocumentsForm from "@/components/provider/DocumentsForm";
import HoursForm from "@/components/provider/HoursForm";
import ProfileForm from "@/components/provider/ProfileForm";
import Section from "@/components/provider/Section";
import ServicesForm from "@/components/provider/ServicesForm";
import SubmitCard from "@/components/provider/SubmitCard";
import type { Profile, ServiceInfo, Status } from "@/components/provider/types";
import { api, ApiError } from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "ready"; profile: Profile | null; services: ServiceInfo[] }
  | { kind: "error"; message: string };

const BANNERS: Record<Status, { title: string; text: string; tone: string }> = {
  PENDING: {
    title: "Finish your setup",
    text: "Complete the sections below, then submit your profile for review.",
    tone: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-100",
  },
  DOCUMENTS_SUBMITTED: {
    title: "Under review",
    text: "Our team is checking your documents. You will be visible to customers once you are verified.",
    tone: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100",
  },
  VERIFIED: {
    title: "You are verified",
    text: "Customers in Nashik can now find and book you.",
    tone: "border-green-200 bg-green-50 text-green-900 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-100",
  },
  REJECTED: {
    title: "Changes needed",
    text: "Your application was not approved yet. Fix the points below and submit again.",
    tone: "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100",
  },
  SUSPENDED: {
    title: "Account suspended",
    text: "Your provider account is suspended. Please contact support.",
    tone: "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100",
  },
};

async function fetchProfile(): Promise<Profile | null> {
  try {
    const data = await api<{ profile: Profile }>("/api/providers/me");
    return data.profile;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export default function ProviderHome() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login?role=provider");
      return;
    }
    if (user.role !== "PROVIDER") return;

    let cancelled = false;
    async function load() {
      try {
        const [profile, list] = await Promise.all([
          fetchProfile(),
          api<{ services: ServiceInfo[] }>("/api/services", { auth: false }),
        ]);
        if (!cancelled) setState({ kind: "ready", profile, services: list.services });
      } catch (e) {
        if (!cancelled) {
          setState({ kind: "error", message: e instanceof ApiError ? e.message : "Could not load your profile" });
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [loading, user, router]);

  // Reload the profile quietly after a save, so the open sections keep their state
  const refresh = useCallback(async () => {
    try {
      const profile = await fetchProfile();
      setState((s) => (s.kind === "ready" ? { ...s, profile } : s));
    } catch {
      /* keep what is on screen */
    }
  }, []);

  if (loading || !user) return <div className="h-40 animate-pulse rounded-3xl bg-surface/70" />;

  if (user.role !== "PROVIDER") {
    return (
      <div className="rounded-3xl border border-line bg-surface p-8">
        <h1 className="text-2xl font-extrabold text-ink">Provider area</h1>
        <p className="mt-2 text-muted">This page is for provider accounts. You are signed in as a {user.role.toLowerCase()}.</p>
      </div>
    );
  }

  if (state.kind === "loading") return <div className="h-40 animate-pulse rounded-3xl bg-surface/70" />;

  if (state.kind === "error") {
    return (
      <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-red-700 dark:bg-red-500/10 dark:text-red-300">
        {state.message}
      </p>
    );
  }

  const { profile, services } = state;
  const status: Status = profile?.verificationStatus ?? "PENDING";
  const suspended = status === "SUSPENDED";
  const noProfile = profile === null;
  const lockedText = suspended ? "Unavailable while your account is suspended" : "Save your profile first";

  const hasServices = (profile?.services.length ?? 0) > 0;
  const hasHours = (profile?.availability.length ?? 0) > 0;
  const hasId = profile?.documents.some((d) => d.type === "ID_PROOF") ?? false;
  const hasPhoto = profile?.documents.some((d) => d.type === "PROFILE_PHOTO") ?? false;
  const docsEditable = status === "PENDING" || status === "REJECTED";

  const banner = profile
    ? BANNERS[status]
    : { ...BANNERS.PENDING, title: `Welcome, ${user.name.split(" ")[0]}`, text: "Let's set up your provider profile so customers can find you." };

  // Open the first section that still needs work
  const firstTodo = noProfile ? 1 : !hasServices ? 2 : !hasHours ? 3 : !(hasId && hasPhoto) ? 4 : status === "PENDING" || status === "REJECTED" ? 5 : 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Provider dashboard</h1>
        <p className="mt-1 text-muted">Manage your profile and booking requests.</p>
      </div>

      <div className={`rounded-2xl border p-5 ${banner.tone}`}>
        <p className="font-bold">{banner.title}</p>
        <p className="mt-1 text-sm">{banner.text}</p>
        {status === "REJECTED" && profile?.rejectionReason && (
          <p className="mt-2 text-sm">
            <strong>Reason:</strong> {profile.rejectionReason}
          </p>
        )}
      </div>
      {status === "VERIFIED" && (
        <Link
          href="/provider/bookings"
          className="flex items-center justify-between rounded-2xl bg-blue-600 px-5 py-4 font-semibold text-white hover:bg-blue-700"
        >
          Open booking requests
          <span aria-hidden="true">→</span>
        </Link>
      )}

      <div className="flex flex-col gap-3">
        <Section
          number={1}
          title="Profile and location"
          summary={profile ? `${profile.city} · travels up to ${profile.serviceRadiusKm} km` : "Your bio, experience, base location and travel radius"}
          done={!noProfile}
          locked={suspended}
          lockedText={lockedText}
          defaultOpen={firstTodo === 1}
        >
          <ProfileForm profile={profile} onSaved={refresh} />
        </Section>

        <Section
          number={2}
          title="Services and prices"
          summary={hasServices ? `${profile!.services.length} service(s) listed` : "What you offer, a starting price and a job length for each"}
          done={hasServices}
          locked={noProfile || suspended}
          lockedText={lockedText}
          defaultOpen={firstTodo === 2}
        >
          {profile && <ServicesForm profile={profile} services={services} onSaved={refresh} />}
        </Section>

        <Section
          number={3}
          title="Weekly working hours"
          summary={hasHours ? `${profile!.availability.length} working day(s) set` : "The days and times you take jobs"}
          done={hasHours}
          locked={noProfile || suspended}
          lockedText={lockedText}
          defaultOpen={firstTodo === 3}
        >
          {profile && <HoursForm profile={profile} onSaved={refresh} />}
        </Section>

        <Section
          number={4}
          title="Documents"
          summary={hasId && hasPhoto ? "Photo ID and profile photo uploaded" : "Government photo ID and a profile photo"}
          done={hasId && hasPhoto}
          locked={noProfile || suspended}
          lockedText={lockedText}
          defaultOpen={firstTodo === 4}
        >
          {profile && <DocumentsForm profile={profile} editable={docsEditable} onSaved={refresh} />}
        </Section>

        <Section
          number={5}
          title="Submit for review"
          summary={status === "VERIFIED" ? "Verified" : status === "DOCUMENTS_SUBMITTED" ? "Submitted, waiting for review" : "Send your profile to our team"}
          done={status === "DOCUMENTS_SUBMITTED" || status === "VERIFIED"}
          locked={noProfile || suspended}
          lockedText={lockedText}
          defaultOpen={firstTodo === 5}
        >
          {profile && <SubmitCard profile={profile} onSubmitted={refresh} />}
        </Section>
      </div>
    </div>
  );
}