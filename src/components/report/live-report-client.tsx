"use client";

import * as React from "react";
import Link from "next/link";
import {
  Download,
  RefreshCw,
  ArrowRight,
  AlertOctagon,
  AlertTriangle,
  Info,
  Gauge,
  Search,
  Smartphone,
  Shield,
  Layout,
  Calendar,
  Globe,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Printer,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreGauge } from "@/components/score-gauge";
import { AiRecommendationsSection } from "@/components/report/ai-recommendations-section";
import type {
  AuditCategory,
  AuditIssueRow,
  AuditReportRow,
  IssueSeverity,
} from "@/types/database";

const CATEGORY_META: {
  key: AuditCategory;
  field: keyof Pick<
    AuditReportRow,
    | "performance_score"
    | "seo_score"
    | "mobile_score"
    | "security_score"
    | "ux_score"
  >;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "performance", field: "performance_score", label: "Performance", icon: Gauge },
  { key: "seo", field: "seo_score", label: "SEO", icon: Search },
  { key: "mobile", field: "mobile_score", label: "Mobile Experience", icon: Smartphone },
  { key: "security", field: "security_score", label: "Security", icon: Shield },
  { key: "ux", field: "ux_score", label: "User Experience", icon: Layout },
];

function severityVariant(severity: IssueSeverity) {
  switch (severity) {
    case "critical":
      return "critical";
    case "high":
      return "high";
    case "medium":
      return "medium";
    case "low":
      return "low";
  }
}

function severityIcon(severity: IssueSeverity) {
  if (severity === "critical") return AlertOctagon;
  if (severity === "high" || severity === "medium") return AlertTriangle;
  return Info;
}

function formatMs(ms: number | null | undefined): string {
  if (typeof ms !== "number") return "Unavailable";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

export function LiveReportClient({ auditId }: { auditId: string }) {
  const [report, setReport] = React.useState<AuditReportRow | null>(null);
  const [issues, setIssues] = React.useState<AuditIssueRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [showAllIssues, setShowAllIssues] = React.useState(false);
  const [pdfLoading, setPdfLoading] = React.useState(false);
  const [pdfMessage, setPdfMessage] = React.useState<string | null>(null);
  const [pdfError, setPdfError] = React.useState<string | null>(null);

  async function handleDownloadPdf() {
    if (!report) return;
    setPdfLoading(true);
    setPdfMessage(null);
    setPdfError(null);
    try {
      const res = await fetch(`/api/reports/${report.id}/pdf`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errJson.error || "Unable to generate PDF report.");
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] || `sitecheck-audit-${report.id}.pdf`;

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);

      setPdfMessage("PDF audit report downloaded.");
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : "Failed to download PDF report."
      );
    } finally {
      setPdfLoading(false);
    }
  }

  React.useEffect(() => {
    let active = true;
    fetch(`/api/scan/${auditId}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        const json = (await res.json()) as {
          report?: AuditReportRow;
          issues?: AuditIssueRow[];
          error?: string;
        };
        if (!res.ok || !json.report) {
          throw new Error(json.error || "Audit report not found.");
        }
        setReport(json.report);
        setIssues(json.issues ?? []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load audit report."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [auditId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 flex items-center justify-center gap-3 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
        Loading verified audit report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="text-xl font-bold text-slate-900">
            Audit Report Unavailable
          </h1>
          <p className="text-sm text-slate-600">
            {error || "We could not find this audit report."}
          </p>
          <Link href="/#scanner">
            <Button variant="primary">Run a New Website Scan</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const telemetry = (report.telemetry ?? {}) as {
    mobilePerformanceScore?: number | null;
    desktopPerformanceScore?: number | null;
    mobileError?: string | null;
    desktopError?: string | null;
    quotaExceeded?: boolean;
    mobileLabMetrics?: {
      lcpMs?: number | null;
      fcpMs?: number | null;
      cls?: number | null;
      tbtMs?: number | null;
      speedIndexMs?: number | null;
      ttfbMs?: number | null;
    } | null;
    desktopLabMetrics?: {
      lcpMs?: number | null;
      fcpMs?: number | null;
      cls?: number | null;
      tbtMs?: number | null;
      speedIndexMs?: number | null;
      ttfbMs?: number | null;
    } | null;
  };

  const hasAnyMetric = (m?: { lcpMs?: number | null; fcpMs?: number | null } | null) =>
    Boolean(m && (typeof m.lcpMs === "number" || typeof m.fcpMs === "number"));

  const activeLabMetrics = hasAnyMetric(telemetry.mobileLabMetrics)
    ? { title: "Mobile Lighthouse Lab Metrics", metrics: telemetry.mobileLabMetrics! }
    : hasAnyMetric(telemetry.desktopLabMetrics)
      ? { title: "Desktop Lighthouse Lab Metrics", metrics: telemetry.desktopLabMetrics! }
      : telemetry.mobileLabMetrics
        ? { title: "Mobile Lighthouse Lab Metrics", metrics: telemetry.mobileLabMetrics }
        : null;

  const topIssues = issues.filter((i) => i.is_top_issue);
  const displayedIssues = showAllIssues
    ? issues
    : topIssues.length > 0
      ? topIssues
      : issues.slice(0, 5);

  const scannedUrl = report.final_url || report.target_url;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Verified Live Audit</Badge>
              {report.http_status && (
                <Badge variant="neutral">HTTP {report.http_status}</Badge>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(report.created_at).toLocaleString()}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5 break-all">
              <Globe className="h-6 w-6 shrink-0 text-violet-600" />
              {scannedUrl}
            </h1>
            <p className="text-sm text-slate-600">
              Evidence-backed audit across Performance, SEO, Mobile Experience,
              Security, and UX.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 print:hidden">
            <Button
              variant="outlineLight"
              size="md"
              onClick={handleDownloadPdf}
              disabled={pdfLoading}
            >
              {pdfLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Download PDF
                </>
              )}
            </Button>
            <Button
              variant="outlineLight"
              size="md"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Link href={`/analyzing?url=${encodeURIComponent(scannedUrl)}`}>
              <Button variant="outlineLight" size="md">
                <RefreshCw className="h-4 w-4" />
                Rescan Website
              </Button>
            </Link>
            <Link
              href={`/contact?url=${encodeURIComponent(scannedUrl)}&auditId=${encodeURIComponent(report.id)}&source=report_page`}
            >
              <Button variant="primary" size="md">
                Request Professional Help
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {pdfMessage && (
          <div
            role="status"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 print:hidden"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {pdfMessage}
            </span>
            <button
              type="button"
              onClick={() => setPdfMessage(null)}
              className="text-xs font-semibold text-emerald-700 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {pdfError && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs sm:text-sm text-rose-700 print:hidden"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {pdfError}
            </span>
            <button
              type="button"
              onClick={() => setPdfError(null)}
              className="text-xs font-semibold text-rose-700 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {(telemetry.quotaExceeded || telemetry.mobileError || telemetry.desktopError) && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-800">
            Partial measurement notice:{" "}
            {telemetry.quotaExceeded
              ? "Google PageSpeed Insights API quota was temporarily exceeded; available HTML and Security checks are shown."
              : telemetry.mobileError || telemetry.desktopError}
          </div>
        )}
      </Card>

      {/* Overall Score + 5 Category Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-6 sm:p-8 flex flex-col items-center justify-center text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
            Overall Website Health
          </p>
          {report.overall_score !== null ? (
            <ScoreGauge score={report.overall_score} theme="light" />
          ) : (
            <div className="py-8 text-sm font-medium text-slate-500">
              Overall score unavailable (insufficient category telemetry)
            </div>
          )}
          <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
            <span>
              Mobile PSI:{" "}
              <strong className="text-slate-900">
                {telemetry.mobilePerformanceScore ?? "N/A"}
              </strong>
            </span>
            <span>•</span>
            <span>
              Desktop PSI:{" "}
              <strong className="text-slate-900">
                {telemetry.desktopPerformanceScore ?? "N/A"}
              </strong>
            </span>
          </div>
        </Card>

        <div className="lg:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CATEGORY_META.map((cat) => {
            const Icon = cat.icon;
            const score = report[cat.field];
            const barColor =
              score === null
                ? "bg-slate-200"
                : score >= 80
                  ? "bg-emerald-500"
                  : score >= 60
                    ? "bg-violet-600"
                    : "bg-amber-500";
            return (
              <Card key={cat.key} className="p-5 flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-2xl font-bold text-slate-900">
                    {score !== null ? (
                      <>
                        {score}
                        <span className="text-xs font-normal text-slate-400">
                          /100
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-medium text-slate-400">
                        Unavailable
                      </span>
                    )}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {cat.label}
                </h2>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${score ?? 0}%` }}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Lighthouse Lab Metrics */}
      {activeLabMetrics && (
        <Card className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              {activeLabMetrics.title}
            </h2>
            <Badge variant="neutral">Lab Simulation (Not CrUX Field Data)</Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "LCP", val: formatMs(activeLabMetrics.metrics.lcpMs) },
              { label: "FCP", val: formatMs(activeLabMetrics.metrics.fcpMs) },
              {
                label: "CLS",
                val:
                  typeof activeLabMetrics.metrics.cls === "number"
                    ? String(activeLabMetrics.metrics.cls)
                    : "Unavailable",
              },
              { label: "TBT", val: formatMs(activeLabMetrics.metrics.tbtMs) },
              {
                label: "Speed Index",
                val: formatMs(activeLabMetrics.metrics.speedIndexMs),
              },
              { label: "TTFB", val: formatMs(activeLabMetrics.metrics.ttfbMs) },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <p className="text-xs font-medium text-slate-500">{m.label}</p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                  {m.val}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Issues List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {showAllIssues
                ? `All Verified Issues (${issues.length})`
                : `Top ${displayedIssues.length} Most Important Issues`}
            </h2>
            <p className="text-sm text-slate-600">
              Every issue below is backed by measured telemetry from this scan.
            </p>
          </div>
          {issues.length > 5 && (
            <Button
              variant="outlineLight"
              size="sm"
              onClick={() => setShowAllIssues((v) => !v)}
            >
              {showAllIssues ? (
                <>
                  Show Top 5 Only
                  <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  View All {issues.length} Issues
                  <ChevronDown className="h-4 w-4" />
                </>
              )}
            </Button>
          )}
        </div>

        {displayedIssues.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-600">
            No issues were flagged across the completed checks.
          </Card>
        ) : (
          <div className="space-y-4">
            {displayedIssues.map((issue, idx) => {
              const SevIcon = severityIcon(issue.severity);
              const ev = (issue.evidence ?? {}) as Record<string, unknown>;
              const recommendedFix =
                typeof ev.recommended_fix === "string"
                  ? ev.recommended_fix
                  : "Review this finding with your developer.";

              return (
                <Card key={issue.id} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                        #{idx + 1}
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">
                          {issue.title}
                        </h3>
                        <p className="mt-0.5 text-xs font-mono text-slate-500">
                          Rule: {issue.rule_id}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="neutral" className="capitalize">
                        {issue.category}
                      </Badge>
                      <Badge
                        variant={severityVariant(issue.severity)}
                        className="capitalize"
                      >
                        <SevIcon className="h-3 w-3" />
                        {issue.severity}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Verified Finding
                      </p>
                      <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                        {issue.description}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                        Recommended Fix
                      </p>
                      <p className="mt-1 text-sm text-slate-800 font-medium leading-relaxed">
                        {recommendedFix}
                      </p>
                      <Link
                        href={`/contact?url=${encodeURIComponent(scannedUrl)}&auditId=${encodeURIComponent(report.id)}&issueId=${encodeURIComponent(issue.id)}&source=report_page`}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 print:hidden"
                      >
                        Fix this issue with our team
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <AiRecommendationsSection
        auditId={report.id}
        scannedUrl={scannedUrl}
        hasIssues={issues.length > 0}
      />
    </div>
  );
}
