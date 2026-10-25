"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import AddressModal from "@/components/AddressModal";
import { useAuth } from "@/components/AuthProvider";
import ServiceIcon from "@/components/ServiceIcon";
import ProviderCard from "@/components/search/ProviderCard";
import { api, ApiError } from "@/lib/api";
import { SERVICES } from "@/lib/services";
import type { Address, ProviderResult, SortKey } from "@/lib/types";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "best", label: "Best match" },
  { key: "distance", label: "Nearest" },
  { key: "price", label: "Cheapest" },
  { key: "rating", label: "Top rated" },
];

const ADDRESS_KEY = "localfix_address";

function readStoredAddress() {
  try {
    return sessionStorage.getItem(ADDRESS_KEY);
  } catch {
    return null;
  }
}

function storeAddress(id: string) {
  try {
    sessionStorage.setItem(ADDRESS_KEY, id);
  } catch {
    /* the choice just will not be remembered */
  }
}

const chipBase = "rounded-full border px-4 py-2 text-sm font-semibold transition";
const chipOn = "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300";
const chipOff = "border-line bg-surface text-ink hover:bg-blue-50/60 dark:hover:bg-white/5";

function Notice({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface/70 p-8 text-center">
      <p className="text-lg font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function SearchView() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading } = useAuth();
  const service = params.get("service") ?? "";

  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [sort, setSort] = useState<SortKey>("best");
  const [results, setResults] = useState<ProviderResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCustomer = user?.role === "CUSTOMER";
  const address = addresses?.find((a) => a.id === addressId) ?? null;
  const lat = address?.latitude;
  const lng = address?.longitude;

  // Load the customer's saved addresses
  useEffect(() => {
    if (!isCustomer) return;
    let cancelled = false;
    async function load() {
      try {
        const data = await api<{ addresses: Address[] }>("/api/customers/me/addresses");
        if (cancelled) return;
        setAddresses(data.addresses);
        const stored = readStoredAddress();
        const pick = data.addresses.find((a) => a.id === stored) ?? data.addresses[0] ?? null;
        setAddressId(pick ? pick.id : null);
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiError ? e.message : "Could not load your addresses");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [isCustomer]);

  // Search whenever the service, address or sort changes
  useEffect(() => {
    if (!service || lat === undefined || lng === undefined) return;
    let cancelled = false;
    setSearching(true);
    setError(null);
    api<{ providers: ProviderResult[] }>(
      `/api/search/providers?service=${encodeURIComponent(service)}&lat=${lat}&lng=${lng}&sort=${sort}`,
      { auth: false }
    )
      .then((d) => {
        if (!cancelled) setResults(d.providers);
      })
      .catch((e) => {
        if (!cancelled) {
          setResults(null);
          setError(e instanceof ApiError ? e.message : "Could not search right now");
        }
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service, lat, lng, sort]);

  function pickService(slug: string) {
    router.replace(`/search?service=${slug}`, { scroll: false });
  }

  function pickAddress(id: string) {
    setAddressId(id);
    storeAddress(id);
  }

  function saved(a: Address) {
    setAddresses((prev) => [a, ...(prev ?? [])]);
    pickAddress(a.id);
    setModal(false);
  }

  const here = `/search${service ? `?service=${service}` : ""}`;

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-surface/70" />;

  if (!user) {
    return (
      <Notice
        title="Log in to find providers"
        text="We need to know where the job is so we can show providers who travel to you."
        action={
          <Link href={`/login?next=${encodeURIComponent(here)}`} className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
            Log in / Sign up
          </Link>
        }
      />
    );
  }

  if (!isCustomer) {
    return (
      <Notice
        title="Customer accounts only"
        text="You are signed in as a provider or admin. To book a service, log out and sign up as a customer with a different email."
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Find a provider</h1>
        <p className="mt-1 text-muted">Verified professionals in Nashik, ranked for you.</p>
      </div>

      {/* 1. Address */}
      <section className="rounded-3xl border border-line bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold text-ink">1. Where do you need the service?</h2>
          <button
            type="button"
            onClick={() => setModal(true)}
            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
          >
            + Add address
          </button>
        </div>

        {addresses === null ? (
          <div className="mt-4 h-16 animate-pulse rounded-2xl bg-blue-50/70 dark:bg-white/5" />
        ) : addresses.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No saved address yet. Add one, with a pin on the map, to see providers near you.</p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {addresses.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => pickAddress(a.id)}
                  aria-pressed={a.id === addressId}
                  className={`flex w-full flex-col rounded-2xl border p-4 text-left transition ${
                    a.id === addressId ? chipOn : "border-line hover:bg-blue-50/60 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="font-bold text-ink">{a.label}</span>
                  <span className="truncate text-sm text-muted">{a.line1}</span>
                  <span className="text-xs text-muted">{a.city} {a.pincode}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 2. Service */}
      <section className="rounded-3xl border border-line bg-surface p-5">
        <h2 className="font-bold text-ink">2. What do you need?</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {SERVICES.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => pickService(s.slug)}
              aria-pressed={service === s.slug}
              className={`flex items-center gap-2 ${chipBase} ${service === s.slug ? chipOn : chipOff}`}
            >
              <ServiceIcon slug={s.slug} size="sm" className="h-7! w-7!" />
              {s.name}
            </button>
          ))}
        </div>
      </section>

      {/* Results */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-ink">
            {results ? `${results.length} provider${results.length === 1 ? "" : "s"} available` : "Providers"}
          </h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sort providers">
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSort(s.key)}
                aria-pressed={sort === s.key}
                className={`${chipBase} py-1.5 ${sort === s.key ? chipOn : chipOff}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-red-50 px-5 py-4 text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </p>
        )}

        {!service ? (
          <Notice title="Choose a service" text="Pick what you need above and we will show who can help." />
        ) : !address ? (
          <Notice title="Add your address" text="We show providers who can travel to your address." />
        ) : searching && !results ? (
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-3xl bg-surface/70" />
            ))}
          </div>
        ) : results && results.length === 0 ? (
          <Notice
            title="No providers free right now"
            text="No verified provider near this address has a free time in the next 7 days for this service. Try another service or address."
          />
        ) : (
          <div className={`flex flex-col gap-4 transition-opacity ${searching ? "opacity-60" : ""}`}>
            {results?.map((p, i) => (
              <ProviderCard
                key={p.providerId}
                p={p}
                service={service}
                addressId={address.id}
                showScore={sort === "best"}
                isBest={i === 0}
              />
            ))}
          </div>
        )}
      </section>

      {modal && <AddressModal onClose={() => setModal(false)} onSaved={saved} />}
    </div>
  );
}