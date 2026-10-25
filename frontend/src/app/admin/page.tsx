import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import AdminView from "@/components/admin/AdminView";

export const metadata: Metadata = { title: "Admin – LocalFix" };

export default function AdminPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <AdminView />
      </main>
      <Footer />
    </>
  );
}
