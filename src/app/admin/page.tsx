import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";

async function AdminGate() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login?error=unauthorized");
  }

  return <AdminDashboardClient adminEmail={admin.email} />;
}

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <Navbar theme="light" />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
              Verifying administrator session...
            </div>
          }
        >
          <AdminGate />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
