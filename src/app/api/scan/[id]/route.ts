import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid audit ID." }, { status: 400 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data: report, error } = await supabase
      .from("audit_reports")
      .select(
        "id, target_url, final_url, http_status, scan_status, error_message, overall_score, performance_score, seo_score, mobile_score, security_score, ux_score, telemetry, scan_duration_ms, created_at, completed_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Unable to load audit report." },
        { status: 500 }
      );
    }

    if (!report) {
      return NextResponse.json(
        { error: "Audit report not found." },
        { status: 404 }
      );
    }

    const { data: issues } = await supabase
      .from("audit_issues")
      .select("*")
      .eq("audit_report_id", id)
      .order("priority_rank", { ascending: true });

    return NextResponse.json({
      report,
      issues: issues ?? [],
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve audit report." },
      { status: 500 }
    );
  }
}
