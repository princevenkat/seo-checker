import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("audit_reports")
      .select(
        "id, target_url, final_url, scan_status, overall_score, performance_score, seo_score, mobile_score, security_score, ux_score, scan_duration_ms, created_at, completed_at"
      )
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: "Unable to load scan history." },
        { status: 500 }
      );
    }

    return NextResponse.json({ history: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve scan history." },
      { status: 500 }
    );
  }
}
