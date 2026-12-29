import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getPageSpeedApiKey } from "@/lib/env";
import { normalizeAndValidateUrl, SsrfError } from "@/lib/security/ssrf";
import { safeFetch } from "@/lib/security/safe-fetch";
import {
  PageSpeedConfigError,
  runPageSpeedAudit,
} from "@/lib/audit/pagespeed";
import { runHtmlAudit } from "@/lib/audit/html-inspector";
import { runSecurityAudit } from "@/lib/audit/security-inspector";
import {
  computeAuditScores,
  rankAndDeduplicateIssues,
} from "@/lib/audit/scorer";
import { getOrGenerateAiRecommendations } from "@/lib/ai/service";
import type {
  HtmlAuditResult,
  PageSpeedAuditResult,
  SecurityAuditResult,
  VerifiedIssue,
} from "@/lib/audit/types";

export interface RunWebsiteScanResult {
  auditId: string;
  targetUrl: string;
  finalUrl: string;
  status: "completed" | "failed";
}

export async function runWebsiteScan(params: {
  rawUrl: string;
  ipHash: string;
}): Promise<RunWebsiteScanResult> {
  const startedAt = Date.now();

  // Ensure PSI API key is configured before creating a scan record
  try {
    getPageSpeedApiKey();
  } catch (err) {
    throw new PageSpeedConfigError(
      err instanceof Error ? err.message : "PageSpeed API key missing."
    );
  }

  const normalizedUrl = normalizeAndValidateUrl(params.rawUrl);
  const targetUrl = normalizedUrl.toString();
  const normalizedDomain = normalizedUrl.hostname.toLowerCase().replace(/^www\./, "");

  const supabase = createSupabaseAdminClient();

  // Upsert website record
  const { data: existingSite } = await supabase
    .from("websites")
    .select("id, total_scans")
    .eq("normalized_domain", normalizedDomain)
    .maybeSingle();

  let websiteId: string;
  let nextTotalScans = 1;

  if (existingSite) {
    websiteId = existingSite.id;
    nextTotalScans = (existingSite.total_scans ?? 0) + 1;
  } else {
    const { data: createdSite, error: siteErr } = await supabase
      .from("websites")
      .insert({
        normalized_domain: normalizedDomain,
        canonical_url: `${normalizedUrl.protocol}//${normalizedUrl.hostname}`,
        total_scans: 0,
      })
      .select("id")
      .single();

    if (siteErr || !createdSite) {
      throw new Error("Unable to initialize website record.");
    }
    websiteId = createdSite.id;
  }

  // Create audit_reports record in 'running' state
  const { data: auditRow, error: auditCreateErr } = await supabase
    .from("audit_reports")
    .insert({
      website_id: websiteId,
      target_url: targetUrl,
      scan_status: "running",
    })
    .select("id")
    .single();

  if (auditCreateErr || !auditRow) {
    throw new Error("Unable to create audit report record.");
  }

  const auditId = auditRow.id;

  try {
    // 1. SSRF-safe fetch of the target HTML & headers
    const pageFetch = await safeFetch(targetUrl, {
      timeoutMs: 12_000,
      maxBytes: 2 * 1024 * 1024,
      maxRedirects: 5,
      allowedContentTypes: ["text/html", "application/xhtml+xml"],
    });

    const finalUrl = pageFetch.finalUrl;

    // 2. Run PageSpeed, HTML SEO/Mobile/UX, and Security checks in parallel
    const [psiSettled, htmlSettled, secSettled] = await Promise.allSettled([
      runPageSpeedAudit(finalUrl),
      runHtmlAudit({ finalUrl, htmlBody: pageFetch.body }),
      runSecurityAudit({
        finalUrl,
        headers: pageFetch.headers,
        htmlBody: pageFetch.body,
      }),
    ]);

    const psiResult: PageSpeedAuditResult | null =
      psiSettled.status === "fulfilled" ? psiSettled.value : null;
    const htmlResult: HtmlAuditResult | null =
      htmlSettled.status === "fulfilled" ? htmlSettled.value : null;
    const secResult: SecurityAuditResult | null =
      secSettled.status === "fulfilled" ? secSettled.value : null;

    const allIssues: VerifiedIssue[] = [
      ...(psiResult?.issues ?? []),
      ...(htmlResult?.issues ?? []),
      ...(secResult?.issues ?? []),
    ];

    const rankedIssues = rankAndDeduplicateIssues(allIssues);
    const scores = computeAuditScores({
      psi: psiResult,
      html: htmlResult,
      security: secResult,
    });

    const telemetry = {
      mobilePerformanceScore: psiResult?.mobile.performanceScore ?? null,
      desktopPerformanceScore: psiResult?.desktop.performanceScore ?? null,
      mobileAvailable: psiResult?.mobile.available ?? false,
      desktopAvailable: psiResult?.desktop.available ?? false,
      mobileError: psiResult?.mobile.error ?? null,
      desktopError: psiResult?.desktop.error ?? null,
      quotaExceeded: psiResult?.quotaExceeded ?? false,
      mobileLabMetrics: psiResult?.mobile.labMetrics ?? null,
      desktopLabMetrics: psiResult?.desktop.labMetrics ?? null,
      mobileOpportunities: psiResult?.mobile.opportunities ?? [],
      desktopOpportunities: psiResult?.desktop.opportunities ?? [],
      seoFacts: htmlResult?.facts ?? null,
      securitySummary: secResult
        ? {
            httpsEnabled: secResult.httpsEnabled,
            httpRedirectsToHttps: secResult.httpRedirectsToHttps,
            headers: secResult.headers,
            mixedContentCount: secResult.mixedContentUrls.length,
          }
        : null,
      redirectChain: pageFetch.redirectChain,
    };

    const durationMs = Date.now() - startedAt;

    // 3. Persist audit_issues
    if (rankedIssues.length > 0) {
      const issueRows = rankedIssues.map((issue) => ({
        audit_report_id: auditId,
        rule_id: issue.ruleId,
        category: issue.category,
        severity: issue.severity,
        title: issue.title,
        description: issue.description,
        evidence: {
          ...issue.evidence,
          recommended_fix: issue.recommendedFix,
          source: issue.source,
        },
        priority_rank: issue.priorityRank,
        is_top_issue: issue.isTopIssue,
      }));

      await supabase.from("audit_issues").insert(issueRows);
    }

    // 4. Mark audit_reports completed
    await supabase
      .from("audit_reports")
      .update({
        final_url: finalUrl,
        http_status: pageFetch.status,
        scan_status: "completed",
        overall_score: scores.overall,
        performance_score: scores.performance,
        seo_score: scores.seo,
        mobile_score: scores.mobile,
        security_score: scores.security,
        ux_score: scores.ux,
        telemetry,
        scan_duration_ms: durationMs,
        completed_at: new Date().toISOString(),
      })
      .eq("id", auditId);

    // 5. Update website stats & scan_usage
    await Promise.all([
      supabase
        .from("websites")
        .update({
          last_scanned_at: new Date().toISOString(),
          total_scans: nextTotalScans,
        })
        .eq("id", websiteId),
      supabase.from("scan_usage").insert({
        audit_report_id: auditId,
        ip_hash: params.ipHash,
        normalized_domain: normalizedDomain,
        ai_used: false,
        status: "success",
      }),
    ]);

    // 6. Trigger Gemini AI Recommendations (non-blocking for scan success)
    try {
      await getOrGenerateAiRecommendations({ reportId: auditId });
    } catch {
      // Scan report remains available even if AI generation fails
    }

    return {
      auditId,
      targetUrl,
      finalUrl,
      status: "completed",
    };
  } catch (err) {
    const message =
      err instanceof SsrfError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Website scan failed unexpectedly.";

    await Promise.all([
      supabase
        .from("audit_reports")
        .update({
          scan_status: "failed",
          error_message: message,
          scan_duration_ms: Date.now() - startedAt,
          completed_at: new Date().toISOString(),
        })
        .eq("id", auditId),
      supabase.from("scan_usage").insert({
        audit_report_id: auditId,
        ip_hash: params.ipHash,
        normalized_domain: normalizedDomain,
        ai_used: false,
        status: err instanceof SsrfError ? "blocked" : "failed",
      }),
    ]);

    throw err;
  }
}
