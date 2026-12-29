import type { AuditCategory, IssueSeverity } from "@/types/database";

export interface VerifiedIssue {
  ruleId: string;
  category: AuditCategory;
  severity: IssueSeverity;
  title: string;
  description: string;
  recommendedFix: string;
  source: "lighthouse" | "html_crawler" | "security_headers" | "ux_heuristic";
  evidence: Record<string, unknown>;
}

export interface LabMetrics {
  lcpMs: number | null;
  fcpMs: number | null;
  cls: number | null;
  tbtMs: number | null;
  speedIndexMs: number | null;
  ttfbMs: number | null;
}

export interface LighthouseOpportunity {
  id: string;
  title: string;
  description: string;
  displayValue: string | null;
  savingsMs: number | null;
  savingsBytes: number | null;
  score: number | null;
}

export interface PageSpeedStrategyResult {
  strategy: "mobile" | "desktop";
  available: boolean;
  error?: string;
  performanceScore: number | null;
  seoScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  labMetrics: LabMetrics;
  opportunities: LighthouseOpportunity[];
  tapTargetsPassed: boolean | null;
  contentWidthPassed: boolean | null;
}

export interface PageSpeedAuditResult {
  mobile: PageSpeedStrategyResult;
  desktop: PageSpeedStrategyResult;
  quotaExceeded: boolean;
  issues: VerifiedIssue[];
}

export interface SecurityAuditResult {
  available: boolean;
  score: number | null;
  httpsEnabled: boolean;
  httpRedirectsToHttps: boolean | null;
  headers: {
    hsts: boolean;
    csp: boolean;
    xContentTypeOptions: boolean;
    referrerPolicy: boolean;
    permissionsPolicy: boolean;
  };
  mixedContentUrls: string[];
  issues: VerifiedIssue[];
}

export interface HtmlAuditResult {
  available: boolean;
  seoScore: number;
  mobileScore: number;
  uxScore: number;
  facts: {
    title: string | null;
    titleLength: number;
    metaDescriptionLength: number;
    hasCanonical: boolean;
    h1Count: number;
    headingHierarchySkipped: boolean;
    totalImages: number;
    imagesMissingAlt: number;
    responsiveImagesCount: number;
    hasViewportMeta: boolean;
    hasNoindex: boolean;
    robotsTxtPresent: boolean | null;
    sitemapPresent: boolean | null;
    hasOpenGraph: boolean;
    internalLinksChecked: number;
    brokenInternalLinks: string[];
    hasNavLandmark: boolean;
    formsInputsTotal: number;
    formsInputsMissingLabel: number;
    hasPrimaryCtaSignal: boolean;
  };
  issues: VerifiedIssue[];
}

export interface RankedIssue extends VerifiedIssue {
  priorityRank: number;
  isTopIssue: boolean;
}

export interface AuditScores {
  overall: number | null;
  performance: number | null;
  seo: number | null;
  mobile: number | null;
  security: number | null;
  ux: number | null;
}
