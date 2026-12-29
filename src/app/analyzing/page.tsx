import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AnalyzingClient } from "@/components/analyzing/analyzing-client";

export default function AnalyzingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#060918] text-slate-50 bg-grid-dark">
      <Navbar theme="dark" />
      <main className="flex-1 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm text-slate-400">
              Preparing diagnostic view...
            </div>
          }
        >
          <AnalyzingClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
