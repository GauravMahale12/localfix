import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import RequestsView from "@/components/provider/RequestsView";

export const metadata: Metadata = { title: "Booking requests – LocalFix" };

export default function ProviderBookingsPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <RequestsView />
      </main>
      <Footer />
    </>
  );
}
