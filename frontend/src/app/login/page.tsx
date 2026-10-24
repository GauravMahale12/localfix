import type { Metadata } from "next";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Log in – LocalFix" };

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-start justify-center px-4 py-10 sm:px-6 sm:py-16">
        <Suspense fallback={<div className="h-72 w-full max-w-md animate-pulse rounded-3xl bg-surface/70" />}>
          <LoginForm />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}