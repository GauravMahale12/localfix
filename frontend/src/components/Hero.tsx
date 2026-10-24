import Image from "next/image";
import Link from "next/link";
import SearchBar from "@/components/SearchBar";

const BADGES = [
  {
    title: "ID verified",
    text: "Checked by our team",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
    icon: (
      <>
        <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  },
  {
    title: "Clear prices",
    text: "Know before you book",
    color: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
    icon: <path d="M7 5h10M7 9h10M7 5c5 0 7 2 7 4s-2 4-7 4l6 6" />,
  },
  {
    title: "Easy booking",
    text: "Pick date and time",
    color: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    icon: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </>
    ),
  },
];

export default function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="relative isolate rounded-3xl shadow-sm">
        {/* Background layer: only this part is clipped, so the dropdown can overflow */}
        <div className="absolute inset-0 -z-10 overflow-hidden rounded-3xl bg-blue-50 dark:bg-[#0b1220]">
          <Image
            src="/images/hero.webp"
            alt="A LocalFix professional ready to help at your home"
            fill
            priority
            sizes="(min-width: 1152px) 1120px, 100vw"
            className="object-cover object-[80%_25%] saturate-110 dark:brightness-90"
          />
          {/* Light fade */}
          <div className="absolute inset-0 bg-linear-to-b from-blue-50/95 via-blue-50/70 to-blue-50/25 dark:hidden lg:bg-linear-to-r lg:from-blue-50 lg:from-25% lg:via-blue-50/55 lg:via-45% lg:to-transparent" />
          {/* Dark fade */}
          <div className="absolute inset-0 hidden bg-linear-to-b from-[#0b1220]/95 via-[#0b1220]/75 to-[#0b1220]/40 dark:block lg:bg-linear-to-r lg:from-[#0b1220] lg:from-25% lg:via-[#0b1220]/60 lg:via-45% lg:to-[#0b1220]/10" />
        </div>

        <div className="relative flex min-h-[440px] flex-col justify-center gap-5 p-6 sm:p-10 lg:min-h-[480px] lg:max-w-[62%] lg:p-12">
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-blue-100 bg-surface px-4 py-1.5 text-sm font-semibold text-blue-700 shadow-sm dark:border-line dark:text-blue-300">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
            </svg>
            Home care made easy
          </span>

          <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-6xl">
            Your Home
            <span className="block bg-linear-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-violet-400">
              Our Experts
            </span>
          </h1>
          <p className="max-w-md text-lg font-medium leading-snug text-ink/80">
            Get reliable professionals for all your home needs. Book trusted services, at your convenience.
          </p>
          <SearchBar />
          <ul className="flex flex-wrap gap-2">
            {BADGES.map((b) => (
              <li key={b.title} className="flex items-center gap-2.5 rounded-2xl bg-surface/90 px-3 py-2 shadow-sm">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${b.color}`}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {b.icon}
                  </svg>
                </span>
                <span className="leading-tight">
                  <span className="block text-sm font-semibold text-ink">{b.title}</span>
                  <span className="block text-xs text-muted">{b.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="absolute bottom-6 right-6 hidden w-60 items-center justify-between gap-3 rounded-2xl bg-surface p-4 shadow-xl lg:flex">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span aria-hidden="true">★</span> Expert
            </p>
            <p className="mt-1 text-sm font-bold leading-snug text-ink">Verified &amp; trusted professionals</p>
            <p className="text-xs text-muted">All in one place</p>
          </div>
          <Link href="/search" aria-label="Find providers" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-900">
            →
          </Link>
        </div>
      </div>
    </section>
  );
}