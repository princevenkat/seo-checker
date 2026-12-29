import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { runHtmlAudit } from "@/lib/audit/html-inspector";
import { runSecurityAudit } from "@/lib/audit/security-inspector";
import { runPageSpeedAudit, PageSpeedConfigError } from "@/lib/audit/pagespeed";
import {
  computeAuditScores,
  rankAndDeduplicateIssues,
} from "@/lib/audit/scorer";

describe("SEO, Security, PageSpeed, and Scoring Auditors", () => {
  const prevPsiKey = process.env.PAGESPEED_API_KEY;
  const prevGooglePsiKey = process.env.GOOGLE_PAGESPEED_API_KEY;

  beforeEach(() => {
    process.env.PAGESPEED_API_KEY = "test-psi-key";
  });

  afterEach(() => {
    process.env.PAGESPEED_API_KEY = prevPsiKey;
    process.env.GOOGLE_PAGESPEED_API_KEY = prevGooglePsiKey;
  });

  it("detects missing SEO metadata and UX heuristics from real HTML", async () => {
    const html = `
      <!doctype html>
      <html>
        <head></head>
        <body>
          <img src="/hero.png" />
          <form><input type="text" name="email" /></form>
        </body>
      </html>
    `;

    const res = await runHtmlAudit({
      finalUrl: "https://example.com/",
      htmlBody: html,
      skipNetworkSubchecks: true,
    });

    const ruleIds = res.issues.map((i) => i.ruleId);
    expect(ruleIds).toContain("seo-missing-title");
    expect(ruleIds).toContain("seo-missing-meta-description");
    expect(ruleIds).toContain("seo-missing-canonical");
    expect(ruleIds).toContain("seo-missing-h1");
    expect(ruleIds).toContain("seo-images-missing-alt");
    expect(ruleIds).toContain("mobile-missing-viewport");
    expect(ruleIds).toContain("ux-form-inputs-missing-labels");
    expect(res.seoScore).toBeLessThan(100);
  });

  it("detects missing security headers and mixed content", async () => {
    const res = await runSecurityAudit({
      finalUrl: "https://example.com/",
      headers: { "content-type": "text/html" },
      htmlBody: `<script src="http://cdn.example.com/app.js"></script>`,
      checkHttpRedirect: false,
    });

    const ruleIds = res.issues.map((i) => i.ruleId);
    expect(ruleIds).toContain("sec-missing-hsts");
    expect(ruleIds).toContain("sec-missing-csp");
    expect(ruleIds).toContain("sec-missing-x-content-type");
    expect(ruleIds).toContain("sec-mixed-content");
    expect(res.score).toBeLessThan(100);
  });

  it("throws PageSpeedConfigError when API key is missing", async () => {
    delete process.env.PAGESPEED_API_KEY;
    delete process.env.GOOGLE_PAGESPEED_API_KEY;

    await expect(runPageSpeedAudit("https://example.com")).rejects.toThrow(
      PageSpeedConfigError
    );
  });

  it("handles PageSpeed HTTP 429 quota errors and partial failures gracefully", async () => {
    const mockFetch429 = async () =>
      new Response(JSON.stringify({ error: { code: 429, message: "Quota" } }), {
        status: 429,
      });

    const psi = await runPageSpeedAudit(
      "https://example.com",
      mockFetch429 as typeof fetch
    );
    expect(psi.quotaExceeded).toBe(true);
    expect(psi.mobile.available).toBe(false);
    expect(psi.desktop.available).toBe(false);
    expect(psi.mobile.performanceScore).toBeNull();

    // Partial scan: PSI unavailable, HTML & Security available
    const html = await runHtmlAudit({
      finalUrl: "https://example.com/",
      htmlBody:
        "<html><head><title>Valid Example Title Here</title><meta name='viewport' content='width=device-width, initial-scale=1'></head><body><nav></nav><h1>Hello</h1><button>Go</button></body></html>",
      skipNetworkSubchecks: true,
    });
    const sec = await runSecurityAudit({
      finalUrl: "https://example.com/",
      headers: {
        "strict-transport-security": "max-age=31536000",
        "content-security-policy": "default-src 'self'",
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
        "permissions-policy": "camera=()",
      },
      htmlBody: "",
      checkHttpRedirect: false,
    });

    const scores = computeAuditScores({ psi, html, security: sec });
    expect(scores.performance).toBeNull();
    expect(scores.security).toBe(100);
    expect(scores.overall).not.toBeNull();
  });

  it("ranks top 5 issues by severity and deduplicates ruleIds", () => {
    const ranked = rankAndDeduplicateIssues([
      {
        ruleId: "a",
        category: "seo",
        severity: "low",
        title: "Low",
        description: "d",
        recommendedFix: "f",
        source: "html_crawler",
        evidence: {},
      },
      {
        ruleId: "b",
        category: "security",
        severity: "critical",
        title: "Crit",
        description: "d",
        recommendedFix: "f",
        source: "security_headers",
        evidence: {},
      },
      {
        ruleId: "b",
        category: "security",
        severity: "critical",
        title: "Dup",
        description: "d",
        recommendedFix: "f",
        source: "security_headers",
        evidence: {},
      },
    ]);

    expect(ranked).toHaveLength(2);
    expect(ranked[0].ruleId).toBe("b");
    expect(ranked[0].priorityRank).toBe(1);
    expect(ranked[0].isTopIssue).toBe(true);
  });
});
