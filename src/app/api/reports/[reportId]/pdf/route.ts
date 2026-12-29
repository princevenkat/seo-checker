import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  checkSlidingWindowRateLimit,
  getClientIdentifier,
} from "@/lib/security/rate-limit";
import { generateAuditPdfBuffer } from "@/lib/pdf/generator";
import type {
  AiRecommendationRow,
  AuditIssueRow,
  AuditReportRow,
  SiteSettingsRow,
} from "@/types/database";

const uuidSchema = z.string().uuid();

function buildSafeFilename(targetUrl: string, createdAt: string): string {
  let host = "website";
  try {
    host = new URL(targetUrl).hostname.replace(/[^a-zA-Z0-9.-]/g, "-");
  } catch {
    host = "website";
  }
  const datePart = createdAt.slice(0, 10) || "report";
  return `sitecheck-audit-${host}-${datePart}.pdf`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await context.params;
  if (!uuidSchema.safeParse(reportId).success) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  const clientIp = getClientIdentifier(request);
  const rate = checkSlidingWindowRateLimit(
    `pdf:${clientIp}`,
    10,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many PDF download requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const supabase = createSupabaseAdminClient();

    const { data: report, error: reportErr } = await supabase
      .from("audit_reports")
      .select("*")
      .eq("id", reportId)
      .maybeSingle<AuditReportRow>();

    if (reportErr) {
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

    if (report.scan_status !== "completed") {
      return NextResponse.json(
        { error: "PDF export is only available for completed audits." },
        { status: 400 }
      );
    }

    const [issuesRes, aiRes, settingsRes] = await Promise.all([
      supabase
        .from("audit_issues")
        .select("*")
        .eq("audit_report_id", reportId)
        .order("priority_rank", { ascending: true })
        .limit(100),
      supabase
        .from("ai_recommendations")
        .select("*")
        .eq("audit_report_id", reportId)
        .eq("generation_status", "completed")
        .order("priority_order", { ascending: true })
        .limit(20),
      supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    ]);

    const telemetry = (report.telemetry ?? {}) as {
      aiSummaryOverview?: string | null;
    };

    const pdfBuffer = await generateAuditPdfBuffer({
      report,
      issues: (issuesRes.data ?? []) as AuditIssueRow[],
      aiRecommendations: (aiRes.data ?? []) as AiRecommendationRow[],
      aiSummaryOverview: telemetry.aiSummaryOverview ?? null,
      settings: (settingsRes.data ?? null) as Partial<SiteSettingsRow> | null,
    });

    const filename = buildSafeFilename(
      report.final_url || report.target_url,
      report.created_at
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate PDF report." },
      { status: 500 }
    );
  }
}
