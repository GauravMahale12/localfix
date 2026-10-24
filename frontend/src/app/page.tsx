import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import ProviderCta from "@/components/ProviderCta";
import ServiceIcon from "@/components/ServiceIcon";
import { SERVICES } from "@/lib/services";

const STEPS = [
  { n: 1, title: "Pick a service and place", text: "Choose what you need and confirm your exact spot on the map." },
  { n: 2, title: "Compare and book a slot", text: "See price, rating, distance and free times, then send your request." },
  { n: 3, title: "Pay after the job", text: "Settle the final amount in cash or online, then leave a review." },
];

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />

        {/* Popular services */}
        <div className="mt-14">
          <section id="services" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-14 sm:px-6">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Popular Services</h2>
                <p className="mt-1 text-muted">Skilled help for every corner of your home</p>
              </div>
              <Link href="/search" className="shrink-0 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400">
                View all services →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
              {SERVICES.map((s) => (
                <Link
                  key={s.slug}
                  href={`/search?service=${s.slug}`}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                >
                  <div className="relative h-40 overflow-hidden sm:h-44">
                    <Image
                      src={s.image}
                      alt={s.name}
                      fill
                      sizes="(min-width: 1024px) 220px, (min-width: 768px) 33vw, 50vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-slate-900/30 via-transparent to-transparent" />
                  </div>
                  <div className="relative flex flex-1 flex-col px-4 pb-5 pt-9">
                    <ServiceIcon slug={s.slug} className="absolute -top-6 left-4" />
                    <p className="flex items-center justify-between text-lg font-bold text-ink">
                      {s.name}
                      <span className="text-muted transition group-hover:translate-x-1 group-hover:text-blue-600" aria-hidden="true">→</span>
                    </p>
                    <p className="mt-1 text-sm text-muted">{s.blurb}</p>
                    <span className="mt-4 text-sm font-semibold text-blue-600 dark:text-blue-400">Find providers</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Call to action */}
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-linear-to-r from-navy via-blue-900 to-blue-700 p-8 text-white dark:ring-1 dark:ring-white/10 md:p-12">
            <div className="max-w-md">
              <h2 className="text-3xl font-extrabold tracking-tight">Need a Home Service?</h2>
              <p className="mt-2 text-blue-100">Book trusted professionals and get the job done.</p>
              <Link href="/search" className="mt-6 inline-block rounded-xl bg-white px-6 py-3 font-semibold text-blue-700 hover:bg-blue-50">
                Book a Service →
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-blue-100">
              <li>✓ ID-verified providers</li>
              <li>✓ Clear starting prices</li>
              <li>✓ Pick your own time</li>
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-14 sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink">How it works</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl border border-line bg-surface-2 p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 font-bold text-white">{s.n}</span>
                <p className="mt-3 text-lg font-bold text-ink">{s.title}</p>
                <p className="mt-1 text-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* For professionals */}
        <section id="professionals" className="mx-auto max-w-6xl scroll-mt-4 px-4 pb-16 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-blue-100 bg-blue-50 p-8 dark:border-blue-500/20 dark:bg-blue-500/10 md:p-10">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-ink">Do you offer home services?</h2>
              <p className="mt-2 text-muted">
                Join LocalFix, set your own prices and working hours, and get booking requests from customers nearby.
              </p>
            </div>
            <ProviderCta />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
