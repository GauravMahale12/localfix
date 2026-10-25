import type { Metadata } from "next";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import SearchView from "@/components/search/SearchView";

export const metadata: Metadata = { title: "Find providers – LocalFix" };

export default function SearchPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-surface/70" />}>
          <SearchView />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
