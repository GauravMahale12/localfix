import Link from "next/link";
import HeaderActions from "@/components/HeaderActions";
import ThemeToggle from "@/components/ThemeToggle";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-ink">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11 12 4l9 7v9H3z" />
          <path d="m9 14 2 2 4-4" />
        </svg>
      </span>
      LocalFix
    </Link>
  );
}

export default function Header() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <Logo />
      <nav className="hidden items-center gap-8 text-[15px] font-medium text-muted md:flex">
        <Link href="/" className="text-blue-600 dark:text-blue-400">Home</Link>
        <Link href="/#services" className="hover:text-blue-600 dark:hover:text-blue-400">Services</Link>
        <Link href="/#how" className="hover:text-blue-600 dark:hover:text-blue-400">How it works</Link>
        <Link href="/#professionals" className="hover:text-blue-600 dark:hover:text-blue-400">For professionals</Link>
      </nav>
      <div className="flex items-center gap-2 sm:gap-3">
        <span className="hidden items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-sm font-semibold text-blue-800 dark:bg-blue-500/15 dark:text-blue-300 sm:flex">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
            <circle cx="12" cy="9.5" r="2.5" />
          </svg>
          Nashik
        </span>
        <HeaderActions />
        <ThemeToggle />
      </div>
    </header>
  );
}