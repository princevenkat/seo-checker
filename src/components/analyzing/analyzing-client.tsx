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
  ArrowRight,
} from "lucide-react";
import { DarkCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DemoBanner } from "@/components/demo-banner";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "perf",
    label: "Performance checking",
    detail: "Inspecting Core Web Vitals, asset weights & render blocking",
    icon: Gauge,
  },
  {
    id: "seo",
    label: "SEO checking",
    detail: "Evaluating meta tags, canonicals, headings & indexability",
    icon: Search,
  },
  {
    id: "mobile",
    label: "Mobile checking",
    detail: "Testing responsive viewport, tap targets & overflow",
    icon: Smartphone,
  },
  {
    id: "security",
    label: "Security checking",
    detail: "Verifying HTTPS, HSTS, CSP & protective response headers",
    icon: Shield,
  },
];

export function AnalyzingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUrl =
    searchParams.get("url") || "https://northstar-bakery-demo.com";

  const [progress, setProgress] = React.useState(12);
  const [completedSteps, setCompletedSteps] = React.useState(0);

  React.useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [
      setTimeout(() => {
        setProgress(35);
        setCompletedSteps(1);
      }, 650),
      setTimeout(() => {
        setProgress(62);
        setCompletedSteps(2);
      }, 1350),
      setTimeout(() => {
        setProgress(86);
        setCompletedSteps(3);
      }, 2050),
      setTimeout(() => {
        setProgress(100);
        setCompletedSteps(4);
      }, 2700),
      setTimeout(() => {
        router.push(`/report/demo?url=${encodeURIComponent(targetUrl)}`);
      }, 3400),
    ];

    return () => timers.forEach(clearTimeout);
  }, [router, targetUrl]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <DemoBanner
        theme="dark"
        className="mb-6"
        message="Simulated Frontend Demo: This loading sequence previews the scanning UX using sample audit data. Live scanning connects in M3."
      />

      <DarkCard className="p-6 sm:p-10 space-y-8">
        <div className="text-center space-y-3">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-200">
            <Globe className="h-3.5 w-3.5 text-violet-400" />
            <span className="truncate max-w-[260px] sm:max-w-md">{targetUrl}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Putting Your Website Under the Microscope
          </h1>
          <p className="text-sm text-slate-400">
            {completedSteps < 4
              ? "Running simulated multi-layer diagnostic checks..."
              : "Sample report ready! Redirecting you now..."}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>Audit Progress</span>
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
            const isDone = index < completedSteps;
            const isActive = index === completedSteps && completedSteps < 4;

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

        <div className="flex justify-center pt-2">
          <Link href={`/report/demo?url=${encodeURIComponent(targetUrl)}`}>
            <Button variant="secondary" size="sm">
              Jump to Sample Report
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </DarkCard>
    </div>
  );
}
