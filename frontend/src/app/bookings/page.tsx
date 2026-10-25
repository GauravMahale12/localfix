import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import BookingsView from "@/components/customer/BookingsView";

export const metadata: Metadata = { title: "My bookings – LocalFix" };

export default function BookingsPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <BookingsView />
      </main>
      <Footer />
    </>
  );
}
