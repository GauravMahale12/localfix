import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ProviderHome from "@/components/ProviderHome";

export const metadata: Metadata = { title: "Provider dashboard – LocalFix" };

export default function ProviderPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ProviderHome />
      </main>
      <Footer />
    </>
  );
}
