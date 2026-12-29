import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AdminPreviewClient } from "@/components/admin/admin-preview-client";

export default function AdminPreviewPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <Navbar theme="light" />
      <main className="flex-1">
        <AdminPreviewClient />
      </main>
      <Footer />
    </div>
  );
}
