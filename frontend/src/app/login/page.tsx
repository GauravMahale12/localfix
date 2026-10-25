import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Log in – LocalFix" };

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex min-h-[60vh] max-w-6xl flex-col items-center gap-5 px-4 py-10 sm:px-6 sm:py-16">
        <Suspense fallback={<div className="h-72 w-full max-w-md animate-pulse rounded-3xl bg-surface/70" />}>
          <LoginForm />
        </Suspense>
        <p className="text-sm text-muted">
          Are you an administrator?{" "}
          <Link href="/admin/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
            Admin sign in
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
