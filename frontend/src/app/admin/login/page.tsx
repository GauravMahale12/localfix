import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import AdminLoginForm from "@/components/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin sign in – LocalFix",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-start justify-center px-4 py-10 sm:px-6 sm:py-16">
        <AdminLoginForm />
      </main>
      <Footer />
    </>
  );
}
