"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Gauge,
  Search,
  Smartphone,
  Shield,
  CheckCircle2,
  Loader2,
  Globe,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { DarkCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "fetch",
    label: "Validating URL & fetching HTML",
    detail: "Running SSRF protection, DNS checks & inspecting response headers",
    icon: Shield,
  },
  {
    id: "perf",
    label: "Running Google PageSpeed & Lighthouse",
    detail: "Measuring mobile & desktop performance, LCP, CLS, FCP & TBT",
    icon: Gauge,
  },
  {
    id: "seo",
    label: "Auditing Technical SEO & UX",
    detail: "Inspecting title, meta tags, canonicals, headings, robots & links",
    icon: Search,
  },
  {
    id: "save",
    label: "Scoring & saving verified report",
    detail: "Ranking top 5 issues by evidence and saving to Supabase",
    icon: Smartphone,
  },
];

export function AnalyzingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUrl = searchParams.get("url") || "";

  const [progress, setProgress] = React.useState(15);
  const [activeStep, setActiveStep] = React.useState(0);
  const [error, setError] = React.useState<string | null>(
    !targetUrl ? "No website URL was provided to scan." : null
  );
  const startedRef = React.useRef(false);

  React.useEffect(() => {
    if (!targetUrl || startedRef.current) return;
    startedRef.current = true;

    const stepTimers = [
      setTimeout(() => {
        setProgress(38);
        setActiveStep(1);
      }, 1200),
      setTimeout(() => {
        setProgress(65);
        setActiveStep(2);
      }, 3500),
      setTimeout(() => {
        setProgress(85);
        setActiveStep(3);
      }, 6500),
    ];

    fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: targetUrl }),
    })
      .then(async (res) => {
        const text = await res.text();
        let data: { auditId?: string; error?: string } = {};
        try {
          data = JSON.parse(text) as { auditId?: string; error?: string };
        } catch {
          throw new Error(
            res.status === 504
              ? "The target website took too long to respond. Please try again."
              : `Scan service returned an unexpected response (HTTP ${res.status}).`
          );
        }

        if (!res.ok || !data.auditId) {
          throw new Error(data.error || "Unable to complete website scan.");
        }

        stepTimers.forEach(clearTimeout);
        setProgress(100);
        setActiveStep(4);
        setTimeout(() => {
          router.replace(`/report/${data.auditId}`);
        }, 450);
      })
      .catch((err: unknown) => {
        stepTimers.forEach(clearTimeout);
        setError(
          err instanceof Error ? err.message : "Website scan failed."
        );
      });

    return () => {
      stepTimers.forEach(clearTimeout);
    };
  }, [router, targetUrl]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <DarkCard className="p-6 sm:p-10 space-y-8">
        <div className="text-center space-y-3">
          {targetUrl && (
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-200">
              <Globe className="h-3.5 w-3.5 text-violet-400" />
              <span className="truncate max-w-[260px] sm:max-w-md">
                {targetUrl}
              </span>
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {error
              ? "Scan Could Not Be Completed"
              : activeStep >= 4
                ? "Audit Complete"
                : "Putting Your Website Under the Microscope"}
          </h1>
          <p className="text-sm text-slate-400">
            {error
              ? "We could not complete a live audit for this URL."
              : activeStep >= 4
                ? "Redirecting to your verified audit report..."
                : "Running real-time PageSpeed Insights, SEO, mobile, and security checks..."}
          </p>
        </div>

        {error ? (
          <div className="space-y-6">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
            <div className="flex justify-center gap-3">
              <Link href="/#scanner">
                <Button variant="primary" size="md">
                  <ArrowLeft className="h-4 w-4" />
                  Try Another URL
                </Button>
              </Link>
              <Link href="/report/demo">
                <Button variant="secondary" size="md">
                  View Sample Report
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-300">
                <span>Live Audit Progress</span>
                <span className="font-mono text-violet-300">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Step Checklist */}
            <div className="space-y-3">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                const isDone = index < activeStep;
                const isActive = index === activeStep && activeStep < 4;

                return (
                  <div
                    key={step.id}
                    className={cn(
                      "flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors",
                      isDone
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : isActive
                          ? "border-violet-500/40 bg-violet-500/10"
                          : "border-white/10 bg-white/[0.02] opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          isDone
                            ? "bg-emerald-500/20 text-emerald-400"
                            : isActive
                              ? "bg-violet-500/20 text-violet-300"
                              : "bg-white/5 text-slate-400"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">
                          {step.label}
                        </p>
                        <p className="text-xs text-slate-400">{step.detail}</p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      ) : isActive ? (
                        <Loader2 className="h-5 w-5 animate-spin text-violet-400" />
                      ) : (
                        <span className="text-xs text-slate-500">Queued</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </DarkCard>
    </div>
  );
}
