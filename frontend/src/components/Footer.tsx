import Link from "next/link";
import { Logo } from "./Header";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6">
        <Logo />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/#professionals" className="hover:text-blue-600 dark:hover:text-blue-400">
            For professionals
          </Link>
          <Link href="/admin/login" className="hover:text-blue-600 dark:hover:text-blue-400">
            Admin login
          </Link>
          <span>© LocalFix. Currently serving Nashik.</span>
        </div>
      </div>
    </footer>
  );
}
