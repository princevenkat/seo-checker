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
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

  const cleanWa = whatsappNumber.replace(/[^\d]/g, "");
  const whatsappHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        `Hi! I would like help fixing issues found in my SiteCheck AI audit for ${scannedUrl}`
      )}`
    : `/contact?channel=whatsapp&url=${encodeURIComponent(scannedUrl)}&auditId=${encodeURIComponent(auditId)}`;

  const roadmapGroups = [
    {
      key: "immediate" as const,
      title: "1. Fix Immediately",
      items: recs.filter((r) => r.roadmap_phase === "immediate"),
    },
    {
      key: "this_week" as const,
      title: "2. Improve This Week",
      items: recs.filter((r) => r.roadmap_phase === "this_week"),
    },
    {
      key: "long_term" as const,
      title: "3. Long-term Improvements",
      items: recs.filter((r) => r.roadmap_phase === "long_term"),
    },
  ];

  return (
    <section className="space-y-6">
      {/* AI Summary */}
      <Card className="p-6 sm:p-8 border-violet-200 bg-gradient-to-br from-violet-50/80 via-white to-purple-50/50">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              AI Recommendations (Grounded in Verified Findings)
            </div>
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-slate-600 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                Loading AI recommendations...
              </div>
            ) : recs.length > 0 ? (
              <>
                <h2 className="text-xl font-bold text-slate-900">
                  {headline || "Prioritized Improvement Plan"}
                </h2>
                {overview && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {overview}
                  </p>
                )}
              </>
            ) : (
              <>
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
              </>
            )}
          </div>

          {!loading && recs.length === 0 && hasIssues && (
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

      {/* Improvement Roadmap */}
      {recs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {roadmapGroups.map((group) => (
            <Card key={group.key} className="p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">{group.title}</h3>
              {group.items.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No items assigned to this phase.
                </p>
              ) : (
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                      <span>{item.title || item.recommended_fix}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Priority Recommendation Cards */}
      {recs.length > 0 && (
        <div className="space-y-4">
          {recs.map((rec, idx) => (
            <Card key={rec.id} className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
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
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Business Impact
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {rec.business_impact}
                  </p>
                  {rec.expected_benefit && (
                    <p className="text-xs text-slate-500">
                      <strong>Estimated Benefit:</strong> {rec.expected_benefit}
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
                </div>
              </div>
            </Card>
          ))}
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
            href={`/contact?url=${encodeURIComponent(scannedUrl)}&auditId=${encodeURIComponent(auditId)}`}
          >
            <Button variant="primary" size="lg" className="w-full sm:w-auto">
              Request Professional Help
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <a
            href={whatsappHref}
            target={cleanWa ? "_blank" : undefined}
            rel={cleanWa ? "noopener noreferrer" : undefined}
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
