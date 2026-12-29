import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { LiveReportClient } from "@/components/report/live-report-client";

async function ReportLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  return <LiveReportClient auditId={id} />;
}

export default function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <Navbar theme="light" />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
              Loading audit report...
            </div>
          }
        >
          <ReportLoader paramsPromise={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
