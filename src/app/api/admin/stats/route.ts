import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = createSupabaseAdminClient();
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const [
      totalLeadsRes,
      newLeadsRes,
      totalScansRes,
      recentLeadsRes,
      recentAuditsRes,
      settingsRes,
      aiCompletedRes,
      aiFailedRes,
      aiDailyRes,
      aiTokensRes,
      aiLatestRes,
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
      supabase
        .from("ai_recommendations")
        .select("id", { count: "exact", head: true })
        .eq("generation_status", "completed"),
      supabase
        .from("ai_recommendations")
        .select("id", { count: "exact", head: true })
        .eq("generation_status", "failed"),
      supabase
        .from("ai_recommendations")
        .select("id", { count: "exact", head: true })
        .eq("generation_status", "completed")
        .gte("created_at", startOfDay.toISOString()),
      supabase
        .from("ai_recommendations")
        .select("prompt_tokens, completion_tokens")
        .eq("generation_status", "completed")
        .limit(500),
      supabase
        .from("ai_recommendations")
        .select("generation_status, created_at")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const totalTokens = (aiTokensRes.data ?? []).reduce(
      (sum, row) =>
        sum + (row.prompt_tokens ?? 0) + (row.completion_tokens ?? 0),
      0
    );

    return NextResponse.json({
      stats: {
        totalLeads: totalLeadsRes.count ?? 0,
        newEnquiries: newLeadsRes.count ?? 0,
        totalSavedScans: totalScansRes.count ?? 0,
      },
      aiStats: {
        dailyAiUsage: aiDailyRes.count ?? 0,
        totalRecommendations: aiCompletedRes.count ?? 0,
        failedGenerations: aiFailedRes.count ?? 0,
        totalTokens,
        lastGenerationStatus: aiLatestRes.data?.generation_status ?? null,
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
