import { getPageSpeedApiKey } from "@/lib/env";
import type {
  LighthouseOpportunity,
  PageSpeedAuditResult,
  PageSpeedStrategyResult,
  VerifiedIssue,
} from "@/lib/audit/types";

const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

const OPPORTUNITY_IDS = [
  "uses-responsive-images",
  "modern-image-formats",
  "render-blocking-resources",
  "unused-javascript",
  "unused-css-rules",
  "bootup-time",
  "mainthread-work-breakdown",
  "uses-long-cache-ttl",
] as const;

export class PageSpeedConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PageSpeedConfigError";
  }
}

interface PsiRawAudit {
  id?: string;
  title?: string;
  description?: string;
  score?: number | null;
  numericValue?: number;
  displayValue?: string;
  details?: {
    overallSavingsMs?: number;
    overallSavingsBytes?: number;
  };
}

interface PsiApiResponse {
  lighthouseResult?: {
    categories?: {
      performance?: { score?: number | null };
      seo?: { score?: number | null };
      accessibility?: { score?: number | null };
      "best-practices"?: { score?: number | null };
    };
    audits?: Record<string, PsiRawAudit>;
  };
  error?: {
    code?: number;
    message?: string;
  };
}

function emptyStrategy(
  strategy: "mobile" | "desktop",
  error: string
): PageSpeedStrategyResult {
  return {
    strategy,
    available: false,
    error,
    performanceScore: null,
    seoScore: null,
    accessibilityScore: null,
    bestPracticesScore: null,
    labMetrics: {
      lcpMs: null,
      fcpMs: null,
      cls: null,
      tbtMs: null,
      speedIndexMs: null,
      ttfbMs: null,
    },
    opportunities: [],
    tapTargetsPassed: null,
    contentWidthPassed: null,
  };
}

function toScore100(raw: number | null | undefined): number | null {
  if (typeof raw !== "number" || Number.isNaN(raw)) return null;
  return Math.round(raw * 100);
}

function cleanMarkdownLinks(text: string | undefined): string {
  if (!text) return "";
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
}

export function parsePsiResponse(
  strategy: "mobile" | "desktop",
  json: PsiApiResponse
): PageSpeedStrategyResult {
  const lh = json.lighthouseResult;
  if (!lh) {
    return emptyStrategy(strategy, "Lighthouse result missing from PSI response.");
  }

  const cats = lh.categories ?? {};
  const audits = lh.audits ?? {};

  const opportunities: LighthouseOpportunity[] = [];
  for (const id of OPPORTUNITY_IDS) {
    const a = audits[id];
    if (!a) continue;
    const isFailing = typeof a.score === "number" && a.score < 0.9;
    if (!isFailing) continue;

    opportunities.push({
      id,
      title: a.title || id,
      description: cleanMarkdownLinks(a.description),
      displayValue: a.displayValue ?? null,
      savingsMs:
        typeof a.details?.overallSavingsMs === "number"
          ? Math.round(a.details.overallSavingsMs)
          : null,
      savingsBytes:
        typeof a.details?.overallSavingsBytes === "number"
          ? Math.round(a.details.overallSavingsBytes)
          : null,
      score: typeof a.score === "number" ? a.score : null,
    });
  }

  const tapAudit = audits["tap-targets"];
  const widthAudit = audits["content-width"];

  return {
    strategy,
    available: true,
    performanceScore: toScore100(cats.performance?.score),
    seoScore: toScore100(cats.seo?.score),
    accessibilityScore: toScore100(cats.accessibility?.score),
    bestPracticesScore: toScore100(cats["best-practices"]?.score),
    labMetrics: {
      lcpMs:
        typeof audits["largest-contentful-paint"]?.numericValue === "number"
          ? Math.round(audits["largest-contentful-paint"].numericValue)
          : null,
      fcpMs:
        typeof audits["first-contentful-paint"]?.numericValue === "number"
          ? Math.round(audits["first-contentful-paint"].numericValue)
          : null,
      cls:
        typeof audits["cumulative-layout-shift"]?.numericValue === "number"
          ? Number(audits["cumulative-layout-shift"].numericValue.toFixed(3))
          : null,
      tbtMs:
        typeof audits["total-blocking-time"]?.numericValue === "number"
          ? Math.round(audits["total-blocking-time"].numericValue)
          : null,
      speedIndexMs:
        typeof audits["speed-index"]?.numericValue === "number"
          ? Math.round(audits["speed-index"].numericValue)
          : null,
      ttfbMs:
        typeof audits["server-response-time"]?.numericValue === "number"
          ? Math.round(audits["server-response-time"].numericValue)
          : null,
    },
    opportunities,
    tapTargetsPassed:
      typeof tapAudit?.score === "number" ? tapAudit.score >= 0.9 : null,
    contentWidthPassed:
      typeof widthAudit?.score === "number" ? widthAudit.score >= 0.9 : null,
  };
}

async function fetchPsiStrategy(
  targetUrl: string,
  strategy: "mobile" | "desktop",
  apiKey: string,
  fetchFn: typeof fetch = fetch
): Promise<{ result: PageSpeedStrategyResult; quotaExceeded: boolean }> {
  const params = new URLSearchParams({
    url: targetUrl,
    strategy,
    key: apiKey,
  });
  params.append("category", "performance");
  params.append("category", "seo");
  params.append("category", "accessibility");
  params.append("category", "best-practices");

  const requestUrl = `${PSI_ENDPOINT}?${params.toString()}`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetchFn(requestUrl, {
        signal: AbortSignal.timeout(45_000),
      });

      if (res.status === 429) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        return {
          result: emptyStrategy(
            strategy,
            "Google PageSpeed Insights API quota exceeded (HTTP 429)."
          ),
          quotaExceeded: true,
        };
      }

      if (!res.ok) {
        return {
          result: emptyStrategy(
            strategy,
            `PageSpeed Insights returned HTTP ${res.status}.`
          ),
          quotaExceeded: false,
        };
      }

      const json = (await res.json()) as PsiApiResponse;
      if (json.error) {
        return {
          result: emptyStrategy(
            strategy,
            json.error.message || "PageSpeed API error."
          ),
          quotaExceeded: json.error.code === 429,
        };
      }

      return {
        result: parsePsiResponse(strategy, json),
        quotaExceeded: false,
      };
    } catch (err) {
      if (attempt === 0) continue;
      return {
        result: emptyStrategy(
          strategy,
          err instanceof Error ? err.message : "PageSpeed request failed."
        ),
        quotaExceeded: false,
      };
    }
  }

  return {
    result: emptyStrategy(strategy, "PageSpeed request failed."),
    quotaExceeded: false,
  };
}

function extractPsiIssues(
  mobile: PageSpeedStrategyResult,
  desktop: PageSpeedStrategyResult
): VerifiedIssue[] {
  const issues: VerifiedIssue[] = [];

  // Mobile LCP check
  if (mobile.labMetrics.lcpMs !== null && mobile.labMetrics.lcpMs > 2500) {
    issues.push({
      ruleId: "psi-mobile-lcp",
      category: "performance",
      severity: mobile.labMetrics.lcpMs > 4000 ? "critical" : "high",
      title: `Slow Mobile Largest Contentful Paint (${(mobile.labMetrics.lcpMs / 1000).toFixed(2)}s)`,
      description:
        "Lighthouse mobile lab testing measured Largest Contentful Paint above the 2.5s target.",
      recommendedFix:
        "Optimize and preload the hero image or above-the-fold element, and reduce render-blocking CSS/JS.",
      source: "lighthouse",
      evidence: {
        strategy: "mobile",
        metricType: "lighthouse_lab",
        lcpMs: mobile.labMetrics.lcpMs,
        targetMs: 2500,
      },
    });
  }

  // Mobile CLS check
  if (mobile.labMetrics.cls !== null && mobile.labMetrics.cls > 0.1) {
    issues.push({
      ruleId: "psi-mobile-cls",
      category: "performance",
      severity: mobile.labMetrics.cls > 0.25 ? "high" : "medium",
      title: `Layout Shift Detected on Mobile (CLS ${mobile.labMetrics.cls})`,
      description:
        "Page elements shift unexpectedly during load in Lighthouse mobile lab testing (target <= 0.1).",
      recommendedFix:
        "Add explicit width and height attributes to images/embeds and reserve space for dynamic banners.",
      source: "lighthouse",
      evidence: {
        strategy: "mobile",
        metricType: "lighthouse_lab",
        cls: mobile.labMetrics.cls,
        targetCls: 0.1,
      },
    });
  }

  // Mobile TBT check
  if (mobile.labMetrics.tbtMs !== null && mobile.labMetrics.tbtMs > 300) {
    issues.push({
      ruleId: "psi-mobile-tbt",
      category: "performance",
      severity: mobile.labMetrics.tbtMs > 600 ? "high" : "medium",
      title: `High Mobile Total Blocking Time (${mobile.labMetrics.tbtMs}ms)`,
      description:
        "Main-thread JavaScript execution blocks user input responsiveness in Lighthouse mobile lab testing.",
      recommendedFix:
        "Defer non-critical third-party scripts, code-split large bundles, and reduce main-thread work.",
      source: "lighthouse",
      evidence: {
        strategy: "mobile",
        metricType: "lighthouse_lab",
        tbtMs: mobile.labMetrics.tbtMs,
        targetMs: 200,
      },
    });
  }

  // Tap targets audit
  if (mobile.tapTargetsPassed === false) {
    issues.push({
      ruleId: "psi-mobile-tap-targets",
      category: "mobile",
      severity: "high",
      title: "Mobile Tap Targets Are Too Small or Crowded",
      description:
        "Lighthouse detected interactive elements on mobile that are too small or placed too close together.",
      recommendedFix:
        "Ensure buttons and links are at least 44x44px with adequate spacing between adjacent targets.",
      source: "lighthouse",
      evidence: { strategy: "mobile", auditId: "tap-targets", passed: false },
    });
  }

  // Opportunities from mobile (or desktop if mobile unavailable)
  const oppSource = mobile.available ? mobile : desktop;
  for (const opp of oppSource.opportunities.slice(0, 4)) {
    const severity =
      (opp.savingsMs ?? 0) >= 800 || (opp.savingsBytes ?? 0) >= 300_000
        ? "high"
        : "medium";
    issues.push({
      ruleId: `psi-opp-${opp.id}`,
      category: "performance",
      severity,
      title: opp.title,
      description: opp.description || "Lighthouse identified a performance optimization opportunity.",
      recommendedFix: opp.displayValue
        ? `Address "${opp.title}" (${opp.displayValue}).`
        : `Implement "${opp.title}" based on Lighthouse diagnostics.`,
      source: "lighthouse",
      evidence: {
        strategy: oppSource.strategy,
        auditId: opp.id,
        displayValue: opp.displayValue,
        savingsMs: opp.savingsMs,
        savingsBytes: opp.savingsBytes,
      },
    });
  }

  return issues;
}

export async function runPageSpeedAudit(
  targetUrl: string,
  fetchFn: typeof fetch = fetch
): Promise<PageSpeedAuditResult> {
  let apiKey: string;
  try {
    apiKey = getPageSpeedApiKey();
  } catch (err) {
    throw new PageSpeedConfigError(
      err instanceof Error ? err.message : "Missing PageSpeed API key."
    );
  }

  const [mobileRes, desktopRes] = await Promise.all([
    fetchPsiStrategy(targetUrl, "mobile", apiKey, fetchFn),
    fetchPsiStrategy(targetUrl, "desktop", apiKey, fetchFn),
  ]);

  return {
    mobile: mobileRes.result,
    desktop: desktopRes.result,
    quotaExceeded: mobileRes.quotaExceeded || desktopRes.quotaExceeded,
    issues: extractPsiIssues(mobileRes.result, desktopRes.result),
  };
}
