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
      allLeadsRes,
      totalScansRes,
      recentAuditsRes,
      settingsRes,
      aiCompletedRes,
      aiFailedRes,
      aiDailyRes,
      aiTokensRes,
      aiLatestRes,
    ] = await Promise.all([
      supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("audit_reports")
        .select("id", { count: "exact", head: true }),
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

    const allLeads = allLeadsRes.data ?? [];
    const totalLeads = allLeads.length;
    const totalSavedScans = totalScansRes.count ?? 0;
    const newEnquiries = allLeads.filter((l) => l.lead_status === "New").length;
    const qualifiedLeads = allLeads.filter(
      (l) => l.lead_status === "Qualified" || l.lead_status === "Proposal Sent"
    ).length;
    const wonProjects = allLeads.filter((l) => l.lead_status === "Won").length;
    const conversionRate =
      totalSavedScans > 0
        ? Number(((totalLeads / totalSavedScans) * 100).toFixed(1))
        : 0;

    // Lead source distribution
    const sourceMap = new Map<string, number>();
    for (const l of allLeads) {
      const src = l.lead_source || "contact_page";
      sourceMap.set(src, (sourceMap.get(src) ?? 0) + 1);
    }
    const leadSourceDistribution = [...sourceMap.entries()].map(
      ([source, count]) => ({ source, count })
    );

    // Monthly enquiry trends (last 6 months)
    const monthMap = new Map<string, number>();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() - i);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, 0);
    }
    for (const l of allLeads) {
      const key = String(l.created_at).slice(0, 7);
      if (monthMap.has(key)) {
        monthMap.set(key, (monthMap.get(key) ?? 0) + 1);
      }
    }
    const monthlyEnquiryTrends = [...monthMap.entries()].map(
      ([month, count]) => ({ month, count })
    );

    const totalTokens = (aiTokensRes.data ?? []).reduce(
      (sum, row) =>
        sum + (row.prompt_tokens ?? 0) + (row.completion_tokens ?? 0),
      0
    );

    return NextResponse.json({
      stats: {
        totalLeads,
        newEnquiries,
        qualifiedLeads,
        wonProjects,
        totalSavedScans,
        conversionRate,
      },
      analytics: {
        leadSourceDistribution,
        monthlyEnquiryTrends,
      },
      aiStats: {
        dailyAiUsage: aiDailyRes.count ?? 0,
        totalRecommendations: aiCompletedRes.count ?? 0,
        failedGenerations: aiFailedRes.count ?? 0,
        totalTokens,
        lastGenerationStatus: aiLatestRes.data?.generation_status ?? null,
      },
      recentLeads: allLeads.slice(0, 20),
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
