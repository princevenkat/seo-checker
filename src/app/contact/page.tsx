import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ContactFormClient } from "@/components/contact/contact-form-client";

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <Navbar theme="light" />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-500">
              Loading consultation form...
            </div>
          }
        >
          <ContactFormClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
