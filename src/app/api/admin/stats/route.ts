import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = createSupabaseAdminClient();

    const [
      totalLeadsRes,
      newLeadsRes,
      totalScansRes,
      recentLeadsRes,
      recentAuditsRes,
      settingsRes,
    ] = await Promise.all([
      supabase.from("leads").select("id", { count: "exact", head: true }),
      supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("lead_status", "New"),
      supabase
        .from("audit_reports")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("audit_reports")
        .select("id, target_url, scan_status, overall_score, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    ]);

    return NextResponse.json({
      stats: {
        totalLeads: totalLeadsRes.count ?? 0,
        newEnquiries: newLeadsRes.count ?? 0,
        totalSavedScans: totalScansRes.count ?? 0,
      },
      recentLeads: recentLeadsRes.data ?? [],
      recentAudits: recentAuditsRes.data ?? [],
      settings: settingsRes.data ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load admin statistics." },
      { status: 500 }
    );
  }
}
