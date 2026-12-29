import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { DemoReportClient } from "@/components/report/demo-report-client";

export default function DemoReportPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <Navbar theme="light" />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
              Loading sample audit report...
            </div>
          }
        >
          <DemoReportClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
