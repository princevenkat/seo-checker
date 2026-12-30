"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sparkles,
  Clock,
  Code2,
  ArrowRight,
  MessageCircle,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ChevronDown,
  Zap,
  CalendarClock,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buildWhatsAppEnquiryUrl } from "@/lib/leads/whatsapp";
import { cn } from "@/lib/utils";
import type { AiRecommendationRow } from "@/types/database";

interface AiRecommendationsSectionProps {
  auditId: string;
  scannedUrl: string;
  hasIssues: boolean;
}

function priorityBadge(priority: AiRecommendationRow["priority"]) {
  switch (priority) {
    case "Critical":
      return "critical";
    case "High":
      return "high";
    case "Medium":
      return "medium";
    default:
      return "low";
  }
}

export function AiRecommendationsSection({
  auditId,
  scannedUrl,
  hasIssues,
}: AiRecommendationsSectionProps) {
  const [recs, setRecs] = React.useState<AiRecommendationRow[]>([]);
  const [headline, setHeadline] = React.useState<string | null>(null);
  const [overview, setOverview] = React.useState<string | null>(null);
  const [whatsappNumber, setWhatsappNumber] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [openRecId, setOpenRecId] = React.useState<string | null | undefined>(
    undefined
  );
  const activeOpenId =
    openRecId === undefined ? (recs[0]?.id ?? null) : openRecId;

  React.useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/ai/recommendations/${auditId}`, { cache: "no-store" }).then(
        (r) => r.json()
      ),
      fetch("/api/settings", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(async ([aiData, settingsData]) => {
        if (!active) return;
        const existingRecs = aiData.recommendations ?? [];
        setRecs(existingRecs);
        setHeadline(aiData.summaryHeadline ?? null);
        setOverview(aiData.summaryOverview ?? null);
        if (settingsData?.settings?.whatsapp_number) {
          setWhatsappNumber(settingsData.settings.whatsapp_number);
        }

        // Auto-generate AI recommendations in a separate request if none exist yet
        if (existingRecs.length === 0 && hasIssues) {
          setGenerating(true);
          try {
            const genRes = await fetch("/api/ai/recommendations", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ reportId: auditId }),
            });
            const genText = await genRes.text();
            const genData = JSON.parse(genText);
            if (!active) return;
            if (genRes.ok && genData.recommendations) {
              setRecs(genData.recommendations);
              setHeadline(genData.summaryHeadline ?? null);
              setOverview(genData.summaryOverview ?? null);
            } else if (genRes.status !== 403) {
              setError(genData.error || "Unable to generate AI recommendations.");
            }
          } catch {
            if (active) setError("Unable to generate AI recommendations.");
          } finally {
            if (active) setGenerating(false);
          }
        }
      })
      .catch(() => {
        if (active) setError("Unable to load AI recommendations.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [auditId, hasIssues]);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: auditId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to generate AI recommendations.");
      }
      setRecs(data.recommendations ?? []);
      setHeadline(data.summaryHeadline ?? null);
      setOverview(data.summaryOverview ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate AI recommendations."
      );
    } finally {
      setGenerating(false);
    }
  }

  const waLink = buildWhatsAppEnquiryUrl({
    whatsappNumber,
    websiteUrl: scannedUrl,
    reportId: auditId,
    importantIssues: recs.slice(0, 3).map((r) => r.title || r.recommended_fix),
  });

  const roadmapGroups = [
    {
      key: "immediate" as const,
      title: "Fix Immediately",
      stepLabel: "Phase 1 • Urgent",
      icon: Zap,
      borderTop: "border-t-rose-500",
      badgeClass: "bg-rose-50 text-rose-700 border border-rose-200",
      iconClass: "text-rose-500",
      items: recs.filter((r) => r.roadmap_phase === "immediate"),
    },
    {
      key: "this_week" as const,
      title: "Improve This Week",
      stepLabel: "Phase 2 • Short-Term",
      icon: CalendarClock,
      borderTop: "border-t-violet-500",
      badgeClass: "bg-violet-50 text-violet-700 border border-violet-200",
      iconClass: "text-violet-600",
      items: recs.filter((r) => r.roadmap_phase === "this_week"),
    },
    {
      key: "long_term" as const,
      title: "Long-term Improvements",
      stepLabel: "Phase 3 • Optimization",
      icon: TrendingUp,
      borderTop: "border-t-emerald-500",
      badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      iconClass: "text-emerald-600",
      items: recs.filter((r) => r.roadmap_phase === "long_term"),
    },
  ];

  const devCount = recs.filter((r) => r.requires_developer).length;
  const quickConfigCount = recs.length - devCount;

  return (
    <section className="space-y-6">
      {/* AI Executive Summary */}
      <Card className="overflow-hidden border-violet-200/90 bg-gradient-to-br from-violet-50/70 via-white to-slate-50/80 p-6 sm:p-8">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-600 py-4">
            <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
            Loading AI recommendations...
          </div>
        ) : recs.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-100/80 px-3 py-1 text-xs font-semibold text-violet-800">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                AI Executive Summary (Grounded in Verified Findings)
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {headline || "Prioritized Improvement Plan"}
              </h2>
              {overview && (
                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  {overview}
                </p>
              )}
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white/90 p-5 space-y-4 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Action Breakdown
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-rose-50/80 p-2.5 border border-rose-100">
                  <p className="text-lg font-bold text-rose-700">
                    {roadmapGroups[0].items.length}
                  </p>
                  <p className="text-[11px] font-medium text-rose-600">
                    Immediate
                  </p>
                </div>
                <div className="rounded-xl bg-violet-50/80 p-2.5 border border-violet-100">
                  <p className="text-lg font-bold text-violet-700">
                    {roadmapGroups[1].items.length}
                  </p>
                  <p className="text-[11px] font-medium text-violet-600">
                    This Week
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/80 p-2.5 border border-emerald-100">
                  <p className="text-lg font-bold text-emerald-700">
                    {roadmapGroups[2].items.length}
                  </p>
                  <p className="text-[11px] font-medium text-emerald-600">
                    Long-term
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  <strong className="text-slate-900">{devCount}</strong> Developer
                  tasks
                </span>
                <span>•</span>
                <span>
                  <strong className="text-slate-900">{quickConfigCount}</strong>{" "}
                  Quick configs
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                AI Recommendations (Grounded in Verified Findings)
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {hasIssues
                  ? "AI Analysis Ready to Generate"
                  : "No Issues Requiring AI Remediation"}
              </h2>
              <p className="text-sm text-slate-600">
                {hasIssues
                  ? "Generate plain-language business impact explanations and step-by-step developer fixes from your verified findings."
                  : "No issues were flagged in this scan."}
              </p>
            </div>
            {hasIssues && (
              <Button
                variant="primary"
                size="md"
                onClick={handleGenerate}
                disabled={generating}
                className="shrink-0"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate AI Plan
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Interactive 3-Phase Improvement Roadmap */}
      {recs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {roadmapGroups.map((group) => {
            const PhaseIcon = group.icon;
            return (
              <Card
                key={group.key}
                className={cn("p-5 space-y-3.5 border-t-4", group.borderTop)}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      group.badgeClass
                    )}
                  >
                    <PhaseIcon className="h-3 w-3" />
                    {group.stepLabel}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {group.items.length} item{group.items.length === 1 ? "" : "s"}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {group.title}
                </h3>
                {group.items.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No items assigned to this phase.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenRecId(item.id)}
                          className="group flex w-full items-start gap-2 rounded-lg p-1.5 -mx-1.5 text-left text-xs sm:text-sm text-slate-700 hover:bg-slate-50 hover:text-violet-700 transition-colors cursor-pointer"
                        >
                          <CheckCircle2
                            className={cn(
                              "h-4 w-4 shrink-0 mt-0.5",
                              group.iconClass
                            )}
                          />
                          <span className="leading-snug">
                            {item.title || item.recommended_fix}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Priority Recommendation Cards (Single-Open Accordion) */}
      {recs.length > 0 && (
        <div className="space-y-3">
          {recs.map((rec, idx) => {
            const isOpen = activeOpenId === rec.id;
            return (
              <Card
                key={rec.id}
                className={cn(
                  "overflow-hidden transition-colors",
                  isOpen
                    ? "border-violet-300 ring-1 ring-violet-200/70"
                    : "hover:border-slate-300"
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setOpenRecId(activeOpenId === rec.id ? null : rec.id)
                  }
                  className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:p-6 text-left cursor-pointer"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-violet-600">
                        Recommendation #{idx + 1}
                      </span>
                      {rec.priority && (
                        <Badge variant={priorityBadge(rec.priority)}>
                          {rec.priority}
                        </Badge>
                      )}
                      {rec.category && (
                        <Badge variant="neutral" className="capitalize">
                          {rec.category}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {rec.title || rec.recommended_fix}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 shrink-0">
                    {rec.estimated_effort && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        Est. {rec.estimated_effort}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-violet-700 font-medium">
                      <Code2 className="h-3.5 w-3.5" />
                      {rec.requires_developer
                        ? "Developer Recommended"
                        : "Quick Config"}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-slate-400 transition-transform duration-200 ml-1",
                        isOpen && "rotate-180 text-violet-600"
                      )}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="grid grid-cols-1 gap-4 border-t border-slate-100 px-5 pb-6 pt-4 sm:px-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Business Impact
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {rec.business_impact}
                      </p>
                      {rec.expected_benefit && (
                        <p className="text-xs text-slate-500">
                          <strong>Estimated Benefit:</strong>{" "}
                          {rec.expected_benefit}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                        Recommended Fix &amp; Implementation Steps
                      </p>
                      <p className="text-sm font-medium text-slate-800">
                        {rec.recommended_fix}
                      </p>
                      {Array.isArray(rec.implementation_steps) &&
                        rec.implementation_steps.length > 0 && (
                          <ol className="list-decimal pl-4 space-y-1 text-xs sm:text-sm text-slate-600">
                            {rec.implementation_steps.map((step, sIdx) => (
                              <li key={sIdx}>{step}</li>
                            ))}
                          </ol>
                        )}
                      <div className="pt-2">
                        <Link
                          href={`/contact?url=${encodeURIComponent(scannedUrl)}&auditId=${encodeURIComponent(auditId)}&source=ai_recommendation${rec.audit_issue_id ? `&issueId=${encodeURIComponent(rec.audit_issue_id)}` : ""}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-700"
                        >
                          Request help for this fix
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Professional Services CTA */}
      <Card className="p-8 bg-slate-900 text-white border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="text-xl font-bold">
            Need Help Fixing These Issues?
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Our web development team can help you resolve these issues and
            improve your website&apos;s performance, SEO and user experience.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full lg:w-auto">
          <Link
            href={`/contact?url=${encodeURIComponent(scannedUrl)}&auditId=${encodeURIComponent(auditId)}&source=report_page`}
          >
            <Button variant="primary" size="lg" className="w-full sm:w-auto">
              Request Professional Help
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <a
            href={waLink.href}
            target={waLink.isDirectWhatsApp ? "_blank" : undefined}
            rel={waLink.isDirectWhatsApp ? "noopener noreferrer" : undefined}
          >
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              <MessageCircle className="h-4 w-4 text-emerald-400" />
              Contact via WhatsApp
            </Button>
          </a>
        </div>
      </Card>
    </section>
  );
}
