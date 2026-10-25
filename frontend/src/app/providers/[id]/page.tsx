import type { Metadata } from "next";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ProviderView from "@/components/customer/ProviderView";

export const metadata: Metadata = { title: "Provider – LocalFix" };

export default function ProviderPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface/70" />}>
          <ProviderView />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
