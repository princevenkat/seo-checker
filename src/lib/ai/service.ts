import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AI_PROMPT_VERSION } from "@/lib/ai/prompt";
import {
  GeminiConfigError,
  GeminiGenerationError,
  generateRecommendationsWithGemini,
} from "@/lib/ai/gemini";
import type {
  AiRecommendationRow,
  AuditIssueRow,
  AuditReportRow,
  SiteSettingsRow,
} from "@/types/database";

export interface AiServiceResult {
  status:
    | "completed"
    | "cached"
    | "disabled"
    | "limit_reached"
    | "no_issues"
    | "failed";
  recommendations: AiRecommendationRow[];
  summaryHeadline: string | null;
  summaryOverview: string | null;
  model: string | null;
  promptVersion: string;
  error?: string;
  httpStatus?: number;
}

export async function getStoredAiRecommendations(
  reportId: string
): Promise<{
  recommendations: AiRecommendationRow[];
  summaryHeadline: string | null;
  summaryOverview: string | null;
}> {
  const supabase = createSupabaseAdminClient();
  const [{ data: recs }, { data: report }] = await Promise.all([
    supabase
      .from("ai_recommendations")
      .select("*")
      .eq("audit_report_id", reportId)
      .eq("generation_status", "completed")
      .order("priority_order", { ascending: true }),
    supabase
      .from("audit_reports")
      .select("telemetry")
      .eq("id", reportId)
      .maybeSingle(),
  ]);

  const rows = (recs ?? []) as AiRecommendationRow[];
  const telemetry = (report?.telemetry ?? {}) as {
    aiSummaryOverview?: string | null;
  };

  return {
    recommendations: rows,
    summaryHeadline: rows[0]?.summary_headline ?? null,
    summaryOverview: telemetry.aiSummaryOverview ?? null,
  };
}

export async function getOrGenerateAiRecommendations(params: {
  reportId: string;
  forceRegenerate?: boolean;
}): Promise<AiServiceResult> {
  const { reportId, forceRegenerate = false } = params;
  const supabase = createSupabaseAdminClient();

  // 1. Load site settings
  const { data: settings } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle<SiteSettingsRow>();

  const aiEnabled = settings?.ai_recommendations_enabled ?? true;
  const model = settings?.gemini_model || "gemini-helium";
  const dailyLimit = settings?.daily_ai_limit ?? 150;
  const promptVersion = settings?.ai_prompt_version || AI_PROMPT_VERSION;

  if (!aiEnabled) {
    return {
      status: "disabled",
      recommendations: [],
      summaryHeadline: null,
      summaryOverview: null,
      model,
      promptVersion,
      error: "AI recommendations are currently disabled by the administrator.",
      httpStatus: 403,
    };
  }

  // 2. Verify completed audit report exists
  const { data: report, error: reportErr } = await supabase
    .from("audit_reports")
    .select("*")
    .eq("id", reportId)
    .maybeSingle<AuditReportRow>();

  if (reportErr || !report) {
    return {
      status: "failed",
      recommendations: [],
      summaryHeadline: null,
      summaryOverview: null,
      model,
      promptVersion,
      error: "Audit report not found.",
      httpStatus: 404,
    };
  }

  if (report.scan_status !== "completed") {
    return {
      status: "failed",
      recommendations: [],
      summaryHeadline: null,
      summaryOverview: null,
      model,
      promptVersion,
      error: "AI recommendations can only be generated for completed scans.",
      httpStatus: 400,
    };
  }

  // 3. Reuse cached recommendations for same report + prompt version unless regenerating
  if (!forceRegenerate) {
    const { data: existing } = await supabase
      .from("ai_recommendations")
      .select("*")
      .eq("audit_report_id", reportId)
      .eq("prompt_version", promptVersion)
      .eq("generation_status", "completed")
      .order("priority_order", { ascending: true });

    if (existing && existing.length > 0) {
      const telemetry = (report.telemetry ?? {}) as {
        aiSummaryOverview?: string | null;
      };
      return {
        status: "cached",
        recommendations: existing as AiRecommendationRow[],
        summaryHeadline: existing[0].summary_headline ?? null,
        summaryOverview: telemetry.aiSummaryOverview ?? null,
        model: existing[0].model ?? model,
        promptVersion,
      };
    }
  }

  // 4. Enforce daily AI generation limit
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const { count: todayCount } = await supabase
    .from("ai_recommendations")
    .select("audit_report_id", { count: "exact", head: true })
    .eq("generation_status", "completed")
    .gte("created_at", startOfDay.toISOString());

  if ((todayCount ?? 0) >= dailyLimit * 5) {
    return {
      status: "limit_reached",
      recommendations: [],
      summaryHeadline: null,
      summaryOverview: null,
      model,
      promptVersion,
      error: "Daily AI recommendation limit reached. Please try again tomorrow.",
      httpStatus: 429,
    };
  }

  // 5. Load verified audit issues
  const { data: issuesData } = await supabase
    .from("audit_issues")
    .select("*")
    .eq("audit_report_id", reportId)
    .order("priority_rank", { ascending: true });

  const issues = (issuesData ?? []) as AuditIssueRow[];
  if (issues.length === 0) {
    return {
      status: "no_issues",
      recommendations: [],
      summaryHeadline: "No critical issues detected in this scan.",
      summaryOverview:
        "This website passed the automated checks without flagged issues requiring AI remediation.",
      model,
      promptVersion,
    };
  }

  // 6. Call Gemini API with strict validation
  try {
    const aiResult = await generateRecommendationsWithGemini({
      report,
      issues,
      modelOverride: model,
      promptVersion,
    });

    if (forceRegenerate) {
      await supabase
        .from("ai_recommendations")
        .delete()
        .eq("audit_report_id", reportId);
    }

    const rowsToInsert = aiResult.parsed.recommendations.map((rec, index) => ({
      audit_report_id: reportId,
      audit_issue_id: rec.related_issue_id,
      model: aiResult.model,
      summary_headline: aiResult.parsed.summary_headline,
      explanation: rec.short_explanation,
      business_impact: rec.business_impact,
      recommended_fix: rec.recommended_action,
      priority_order: index + 1,
      prompt_tokens: index === 0 ? aiResult.promptTokens : 0,
      completion_tokens: index === 0 ? aiResult.completionTokens : 0,
      category: rec.category,
      priority: rec.priority,
      title: rec.title,
      why_it_matters: rec.why_it_matters,
      implementation_steps: rec.implementation_steps,
      expected_benefit: rec.expected_benefit,
      estimated_effort: rec.estimated_effort,
      technical_complexity: rec.technical_complexity,
      requires_developer: rec.requires_developer,
      roadmap_phase: rec.roadmap_phase,
      prompt_version: aiResult.promptVersion,
      generation_status: "completed" as const,
      error_message: null,
    }));

    const { data: inserted, error: insertErr } = await supabase
      .from("ai_recommendations")
      .insert(rowsToInsert)
      .select("*");

    if (insertErr) {
      throw new Error("Failed to save AI recommendations in database.");
    }

    // Store summary overview in report telemetry without overwriting scan findings
    const updatedTelemetry = {
      ...(report.telemetry ?? {}),
      aiSummaryOverview: aiResult.parsed.summary_overview,
    };

    await Promise.all([
      supabase
        .from("audit_reports")
        .update({ telemetry: updatedTelemetry })
        .eq("id", reportId),
      supabase
        .from("scan_usage")
        .update({ ai_used: true })
        .eq("audit_report_id", reportId),
    ]);

    return {
      status: "completed",
      recommendations: (inserted ?? []) as AiRecommendationRow[],
      summaryHeadline: aiResult.parsed.summary_headline,
      summaryOverview: aiResult.parsed.summary_overview,
      model: aiResult.model,
      promptVersion: aiResult.promptVersion,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "AI generation failed.";
    const httpStatus =
      err instanceof GeminiConfigError
        ? 503
        : err instanceof GeminiGenerationError
          ? err.status
          : 500;

    // Log failure row without secrets
    await supabase.from("ai_recommendations").insert({
      audit_report_id: reportId,
      audit_issue_id: null,
      model,
      summary_headline: null,
      explanation: "AI generation failed.",
      business_impact: "Unavailable",
      recommended_fix: "Unavailable",
      priority_order: 999,
      prompt_tokens: 0,
      completion_tokens: 0,
      prompt_version: promptVersion,
      generation_status: "failed",
      error_message: message.slice(0, 300),
    });

    return {
      status: "failed",
      recommendations: [],
      summaryHeadline: null,
      summaryOverview: null,
      model,
      promptVersion,
      error: message,
      httpStatus,
    };
  }
}
