"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Download,
  RefreshCw,
  Sparkles,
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
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreGauge } from "@/components/score-gauge";
import { DemoBanner } from "@/components/demo-banner";
import { SAMPLE_AUDIT_REPORT, type AuditCategoryKey, type Severity } from "@/lib/demo-data";

const CATEGORY_ICONS: Record<AuditCategoryKey, React.ElementType> = {
  performance: Gauge,
  seo: Search,
  mobile: Smartphone,
  security: Shield,
  ux: Layout,
};

function severityVariant(severity: Severity) {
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

function severityIcon(severity: Severity) {
  if (severity === "critical") return AlertOctagon;
  if (severity === "high" || severity === "medium") return AlertTriangle;
  return Info;
}

export function DemoReportClient() {
  const searchParams = useSearchParams();
  const displayUrl =
    searchParams.get("url") || SAMPLE_AUDIT_REPORT.targetUrl;

  const [actionNotice, setActionNotice] = React.useState<string | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <DemoBanner
        theme="light"
        message={`Sample Audit Report: Showing illustrative demo findings${searchParams.get("url") ? ` for ${displayUrl}` : ""}. Real-time PageSpeed, security & AI audits launch in M3–M5.`}
      />

      {/* Top Report Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">Sample Report</Badge>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                {SAMPLE_AUDIT_REPORT.scannedAtLabel}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5 break-all">
              <Globe className="h-6 w-6 shrink-0 text-violet-600" />
              {displayUrl}
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Showing your overall health score, 5 category breakdowns, and the
              top 5 highest-impact issues prioritized for business growth.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="outlineLight"
              size="md"
              onClick={() =>
                setActionNotice(
                  "PDF report generation is a visual placeholder in M1 and will be implemented in M8."
                )
              }
            >
              <Download className="h-4 w-4" />
              Download Report
            </Button>
            <Button
              variant="outlineLight"
              size="md"
              onClick={() =>
                setActionNotice(
                  "Live rescanning is a visual placeholder in M1 and connects to the scanning engine in M3."
                )
              }
            >
              <RefreshCw className="h-4 w-4" />
              Rescan Website
            </Button>
            <Link href={`/contact?url=${encodeURIComponent(displayUrl)}`}>
              <Button variant="primary" size="md">
                Request Professional Help
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {actionNotice && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm text-slate-700"
          >
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </Card>

      {/* Overall Score + 5 Category Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-6 sm:p-8 flex flex-col items-center justify-center text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
            Overall Website Health
          </p>
          <ScoreGauge score={SAMPLE_AUDIT_REPORT.overallScore} theme="light" />
          <p className="mt-4 text-xs text-slate-500 max-w-xs leading-relaxed">
            Composite score across Performance, SEO, Mobile Experience,
            Security, and User Experience.
          </p>
        </Card>

        <div className="lg:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SAMPLE_AUDIT_REPORT.categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.key];
            const barColor =
              cat.score >= 80
                ? "bg-emerald-500"
                : cat.score >= 60
                  ? "bg-violet-600"
                  : "bg-amber-500";
            return (
              <Card key={cat.key} className="p-5 flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-2xl font-bold text-slate-900">
                    {cat.score}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </span>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {cat.label}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {cat.summary}
                  </p>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${cat.score}%` }}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* AI Recommendations Panel */}
      <Card className="p-6 sm:p-8 border-violet-200 bg-gradient-to-br from-violet-50/80 via-white to-purple-50/60">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              AI Executive Recommendations (Sample Preview)
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {SAMPLE_AUDIT_REPORT.aiSummary.headline}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {SAMPLE_AUDIT_REPORT.aiSummary.overview}
            </p>
            <ul className="space-y-2 pt-2">
              {SAMPLE_AUDIT_REPORT.aiSummary.priorityOrder.map((step) => (
                <li
                  key={step}
                  className="flex items-start gap-2 text-sm font-medium text-slate-800"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="shrink-0">
            <Link href={`/contact?url=${encodeURIComponent(displayUrl)}`}>
              <Button variant="primary" size="lg">
                Fix These Issues With Our Team
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Top 5 Critical & Important Issues */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Top 5 Most Important Issues
            </h2>
            <p className="text-sm text-slate-600">
              Prioritized by severity and potential revenue impact.
            </p>
          </div>
          <Badge variant="neutral">Showing Top 5 Issues</Badge>
        </div>

        <div className="space-y-4">
          {SAMPLE_AUDIT_REPORT.topIssues.map((issue, idx) => {
            const SevIcon = severityIcon(issue.severity);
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
                        {issue.evidenceLabel}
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

                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      What We Found
                    </p>
                    <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                      {issue.explanation}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Business Impact
                    </p>
                    <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                      {issue.businessImpact}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                      Recommended Improvement
                    </p>
                    <p className="mt-1 text-sm text-slate-800 font-medium leading-relaxed">
                      {issue.recommendation}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Bottom Consultation CTA */}
      <Card className="p-8 bg-slate-900 text-white border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold">
            Want Us to Handle These Improvements?
          </h2>
          <p className="text-sm text-slate-300 max-w-xl">
            Share your website with our senior engineering team and get a clear
            fixed-scope quote to resolve your speed, SEO, and security gaps.
          </p>
        </div>
        <Link href={`/contact?url=${encodeURIComponent(displayUrl)}`} className="shrink-0">
          <Button variant="primary" size="lg">
            Request Professional Help
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </Card>
    </div>
  );
}
