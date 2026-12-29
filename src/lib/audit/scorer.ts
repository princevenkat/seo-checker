import type {
  AuditScores,
  HtmlAuditResult,
  PageSpeedAuditResult,
  RankedIssue,
  SecurityAuditResult,
  VerifiedIssue,
} from "@/lib/audit/types";
import type { IssueSeverity } from "@/types/database";

const SEVERITY_WEIGHT: Record<IssueSeverity, number> = {
  critical: 400,
  high: 300,
  medium: 200,
  low: 100,
};

function averageAvailable(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => typeof v === "number");
  if (valid.length === 0) return null;
  return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
}

export function computeAuditScores(params: {
  psi: PageSpeedAuditResult | null;
  html: HtmlAuditResult | null;
  security: SecurityAuditResult | null;
}): AuditScores {
  const { psi, html, security } = params;

  const performance = psi
    ? averageAvailable([
        psi.mobile.performanceScore,
        psi.desktop.performanceScore,
      ])
    : null;

  const psiSeo = psi
    ? averageAvailable([psi.mobile.seoScore, psi.desktop.seoScore])
    : null;
  const seo =
    psiSeo !== null && html?.available
      ? Math.round(psiSeo * 0.6 + html.seoScore * 0.4)
      : psiSeo !== null
        ? psiSeo
        : html?.available
          ? html.seoScore
          : null;

  const mobilePerf = psi?.mobile.performanceScore ?? null;
  const mobileTapPenalty = psi?.mobile.tapTargetsPassed === false ? 15 : 0;
  const mobile =
    mobilePerf !== null && html?.available
      ? Math.max(
          0,
          Math.round(mobilePerf * 0.5 + html.mobileScore * 0.5) -
            mobileTapPenalty
        )
      : html?.available
        ? Math.max(0, html.mobileScore - mobileTapPenalty)
        : mobilePerf;

  const securityScore = security?.available ? security.score : null;

  const psiA11y = psi
    ? averageAvailable([
        psi.mobile.accessibilityScore,
        psi.desktop.accessibilityScore,
      ])
    : null;
  const ux =
    psiA11y !== null && html?.available
      ? Math.round(psiA11y * 0.5 + html.uxScore * 0.5)
      : html?.available
        ? html.uxScore
        : psiA11y;

  // Overall weighted score only if at least 3 categories have real evidence
  const weightedEntries: { score: number | null; weight: number }[] = [
    { score: performance, weight: 0.3 },
    { score: seo, weight: 0.25 },
    { score: mobile, weight: 0.2 },
    { score: securityScore, weight: 0.15 },
    { score: ux, weight: 0.1 },
  ];

  const available = weightedEntries.filter(
    (e): e is { score: number; weight: number } => e.score !== null
  );

  let overall: number | null = null;
  if (available.length >= 3) {
    const totalWeight = available.reduce((acc, e) => acc + e.weight, 0);
    overall = Math.round(
      available.reduce((acc, e) => acc + e.score * e.weight, 0) / totalWeight
    );
  }

  return {
    overall,
    performance,
    seo,
    mobile,
    security: securityScore,
    ux,
  };
}

export function rankAndDeduplicateIssues(
  issues: VerifiedIssue[]
): RankedIssue[] {
  const seen = new Set<string>();
  const unique: VerifiedIssue[] = [];

  for (const issue of issues) {
    if (seen.has(issue.ruleId)) continue;
    seen.add(issue.ruleId);
    unique.push(issue);
  }

  unique.sort((a, b) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity]);

  return unique.map((issue, idx) => ({
    ...issue,
    priorityRank: idx + 1,
    isTopIssue: idx < 5,
  }));
}
