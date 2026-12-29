import { describe, it, expect } from "vitest";
import { generateAuditPdfBuffer } from "@/lib/pdf/generator";
import type {
  AiRecommendationRow,
  AuditIssueRow,
  AuditReportRow,
} from "@/types/database";

const BASE_REPORT: AuditReportRow = {
  id: "0673fd96-51d5-4f36-8c6c-051167462c3d",
  website_id: "22222222-2222-4222-8222-222222222222",
  target_url: "https://example.com",
  final_url: "https://example.com/",
  http_status: 200,
  scan_status: "completed",
  error_message: null,
  overall_score: 81,
  performance_score: 100,
  seo_score: 66,
  mobile_score: 100,
  security_score: 45,
  ux_score: 83,
  telemetry: {
    mobilePerformanceScore: 100,
    desktopPerformanceScore: 100,
    mobileLabMetrics: {
      lcpMs: 1200,
      fcpMs: 800,
      cls: 0.01,
      tbtMs: 20,
      speedIndexMs: 950,
      ttfbMs: 110,
    },
    seoFacts: {
      title: "Example Domain — Café & Co. 🚀",
      titleLength: 28,
      metaDescriptionLength: 0,
      hasCanonical: false,
      h1Count: 1,
      hasViewportMeta: true,
      responsiveImagesCount: 0,
      totalImages: 0,
    },
    securitySummary: {
      httpsEnabled: true,
      httpRedirectsToHttps: false,
      headers: { hsts: false, csp: false, xContentTypeOptions: false },
      mixedContentCount: 0,
    },
  },
  scan_duration_ms: 4200,
  created_at: "2026-12-29T15:00:00.000Z",
  completed_at: "2026-12-29T15:00:05.000Z",
};

function makeIssue(idx: number): AuditIssueRow {
  return {
    id: `33333333-3333-4333-8333-${String(idx).padStart(12, "0")}`,
    audit_report_id: BASE_REPORT.id,
    rule_id: `rule-${idx}`,
    category: idx % 2 === 0 ? "seo" : "security",
    severity: idx <= 2 ? "high" : "medium",
    title: `Verified Issue #${idx} — Unicode check ✓`,
    description: "Measured finding description.",
    evidence: { recommended_fix: "Apply concrete fix.", count: idx },
    priority_rank: idx,
    is_top_issue: idx <= 5,
    created_at: "2026-12-29T15:00:05.000Z",
  };
}

const SAMPLE_AI_REC: AiRecommendationRow = {
  id: "44444444-4444-4444-8444-444444444444",
  audit_report_id: BASE_REPORT.id,
  audit_issue_id: "33333333-3333-4333-8333-000000000001",
  model: "gemini-helium",
  summary_headline: "Strong performance; focus on security headers & SEO.",
  explanation: "HSTS and CSP headers are missing.",
  business_impact: "Reduces transport security hardening.",
  recommended_fix: "Configure HSTS and CSP headers.",
  priority_order: 1,
  prompt_tokens: 500,
  completion_tokens: 200,
  category: "security",
  priority: "High",
  title: "Enable HSTS & CSP Headers",
  why_it_matters: "Protects visitors against downgrade attacks.",
  implementation_steps: ["Add HSTS header at CDN.", "Deploy CSP policy."],
  expected_benefit: "Estimated improvement in browser security posture.",
  estimated_effort: "Quick fix",
  technical_complexity: "Low",
  requires_developer: true,
  roadmap_phase: "immediate",
  prompt_version: "v1.0.0",
  generation_status: "completed",
  error_message: null,
  created_at: "2026-12-29T15:00:10.000Z",
};

describe("PDF Audit Report Generator (M5)", () => {
  it("generates a valid multi-page PDF with audit data, Unicode safety, and AI recommendations", async () => {
    const buf = await generateAuditPdfBuffer({
      report: BASE_REPORT,
      issues: [makeIssue(1), makeIssue(2), makeIssue(3)],
      aiRecommendations: [SAMPLE_AI_REC],
      aiSummaryOverview: "Overview grounded in verified findings.",
      settings: {
        company_email: "contact@sitecheck.ai",
        whatsapp_number: "+1 555 010 9988",
      },
    });

    expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(5000);
    const pageCount = (buf.toString("latin1").match(/\/Type \/Page\b/g) || []).length;
    expect(pageCount).toBeGreaterThanOrEqual(8);
  });

  it("handles missing AI recommendations and missing optional metrics gracefully", async () => {
    const partialReport: AuditReportRow = {
      ...BASE_REPORT,
      overall_score: null,
      performance_score: null,
      ux_score: null,
      telemetry: {},
    };

    const buf = await generateAuditPdfBuffer({
      report: partialReport,
      issues: [makeIssue(1)],
      aiRecommendations: [],
      aiSummaryOverview: null,
      settings: null,
    });

    expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(3000);
  });

  it("paginates large audit reports cleanly across additional pages", async () => {
    const manyIssues = Array.from({ length: 28 }, (_, i) => makeIssue(i + 1));
    const buf = await generateAuditPdfBuffer({
      report: BASE_REPORT,
      issues: manyIssues,
      aiRecommendations: [],
      aiSummaryOverview: null,
      settings: null,
    });

    const pageCount = (buf.toString("latin1").match(/\/Type \/Page\b/g) || []).length;
    expect(pageCount).toBeGreaterThan(9);
  });
});
