import Link from "next/link";
import {
  Gauge,
  Search,
  SearchCheck,
  Smartphone,
  Shield,
  Layout,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  TrendingUp,
  Wrench,
  Code2,
  Zap,
  MessageCircle,
} from "lucide-react";
import { DarkCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreGauge } from "@/components/score-gauge";
import { SAMPLE_AUDIT_REPORT, type Severity } from "@/lib/demo-data";
import { FaqAccordion } from "@/components/landing/faq-accordion";

const AUDIT_CATEGORIES = [
  {
    icon: Gauge,
    title: "Performance & Speed",
    desc: "Measure Core Web Vitals, render-blocking assets, and image payloads that cost you impatient visitors.",
  },
  {
    icon: Search,
    title: "Technical SEO",
    desc: "Detect missing meta tags, broken canonicals, heading hierarchy gaps, and crawlability blockers.",
  },
  {
    icon: Smartphone,
    title: "Mobile Experience",
    desc: "Catch cramped tap targets, viewport misconfigurations, and horizontal overflow on phones.",
  },
  {
    icon: Shield,
    title: "Security Posture",
    desc: "Verify HTTPS enforcement and critical protective headers like HSTS, CSP, and X-Frame-Options.",
  },
  {
    icon: Layout,
    title: "User Experience",
    desc: "Evaluate visual clarity, above-the-fold messaging, and friction points hurting lead conversions.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Enter Your Website URL",
    desc: "Paste any public website address—no plugins, tracking scripts, or account creation needed.",
  },
  {
    step: "02",
    title: "Deep Multi-Layer Inspection",
    desc: "Our engine evaluates speed, SEO signals, mobile layout, and security headers in seconds.",
  },
  {
    step: "03",
    title: "AI-Prioritized Action Plan",
    desc: "See your top 5 highest-impact issues translated into plain business language and clear fixes.",
  },
  {
    step: "04",
    title: "Fix It Yourself or With Us",
    desc: "Hand the report to your developer—or book our engineering team to resolve everything for you.",
  },
];

const SERVICES = [
  {
    icon: Zap,
    title: "Website Speed Optimization",
    serviceQuery: "Website speed optimization",
    desc: "Core Web Vitals tuning, image pipelines, caching, and bundle trimming for sub-2s loads.",
  },
  {
    icon: SearchCheck,
    title: "Technical SEO Overhaul",
    serviceQuery: "SEO optimization",
    desc: "Structured metadata, schema markup, clean URL architecture, and indexation hygiene.",
  },
  {
    icon: Smartphone,
    title: "Mobile-First Redesign",
    serviceQuery: "Mobile responsiveness",
    desc: "Modern responsive interfaces engineered to convert seamlessly across phones, tablets, and desktops.",
  },
  {
    icon: Code2,
    title: "Custom Web Development",
    serviceQuery: "Website development",
    desc: "High-converting Next.js & React websites built for reliability, security, and growth.",
  },
];

function previewSeverityStyle(severity: Severity) {
  switch (severity) {
    case "critical":
      return {
        pill: "bg-rose-500/15 text-rose-300 border border-rose-500/30",
        icon: AlertOctagon,
        iconColor: "text-rose-400",
      };
    case "high":
      return {
        pill: "bg-orange-500/15 text-orange-300 border border-orange-500/30",
        icon: AlertTriangle,
        iconColor: "text-orange-400",
      };
    case "medium":
      return {
        pill: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
        icon: AlertTriangle,
        iconColor: "text-amber-400",
      };
    default:
      return {
        pill: "bg-sky-500/15 text-sky-300 border border-sky-500/30",
        icon: AlertTriangle,
        iconColor: "text-sky-400",
      };
  }
}

export function HomeSections() {
  return (
    <>
      {/* Trust Bar */}
      <section className="border-y border-white/10 bg-white/[0.02] py-9">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
            {[
              { value: "5 Pillars", label: "Speed, SEO, Mobile, Security & UX" },
              { value: "Top 5 Focus", label: "Prioritized by Business Impact" },
              { value: "Plain English", label: "Zero Confusing Jargon" },
              { value: "100% Free", label: "Instant Check, No Login" },
            ].map((stat) => (
              <div key={stat.value} className="space-y-1">
                <p className="text-lg sm:text-xl font-semibold text-white">
                  {stat.value}
                </p>
                <p className="text-xs sm:text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audit Categories & Why It Matters */}
      <section id="features" className="py-20 lg:py-24 scroll-mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-4">
            <Badge variant="violet">Comprehensive Diagnostics</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Everything Slowing Your Website Down—Revealed
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Most business websites lose qualified leads every day to invisible
              technical issues. SiteCheck AI puts your site under the microscope.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {AUDIT_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <DarkCard
                  key={cat.title}
                  className="h-full p-6 sm:p-7 transition-all duration-200 hover:border-violet-500/40 hover:bg-white/[0.05]"
                >
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">{cat.title}</h3>
                  <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-300">
                    {cat.desc}
                  </p>
                </DarkCard>
              );
            })}

            <DarkCard className="h-full p-6 sm:p-7 border-violet-500/30 bg-gradient-to-br from-violet-600/15 to-purple-600/5">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/30">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-white">
                Why Performance Matters
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-200">
                A 1-second delay reduces conversions, weakens Google rankings,
                and erodes customer trust before your team gets a chance to pitch.
              </p>
            </DarkCard>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-white/10 bg-[#080d22] py-20 lg:py-24 scroll-mt-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-4">
            <Badge variant="darkGlass">Simple 4-Step Workflow</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              From URL to Actionable Clarity in Under 30 Seconds
            </h2>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <DarkCard
                key={item.step}
                className="h-full p-6 transition-colors hover:border-white/20"
              >
                <span className="text-xs font-mono font-semibold text-violet-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-slate-300">
                  {item.desc}
                </p>
              </DarkCard>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Audit Report + AI Recommendation Preview */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-6">
              <Badge variant="violet">Sample Audit Preview</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Clear Scores. Verified Issues. AI-Guided Fixes.
              </h2>
              <p className="text-slate-300 text-base leading-relaxed">
                Instead of overwhelming you with 100 cryptic warnings, SiteCheck
                AI surfaces the top 5 issues holding your business back—paired
                with plain-English business impact and practical recommendations.
              </p>

              <div className="rounded-2xl border border-violet-500/25 bg-violet-500/10 p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-violet-200">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  AI Recommendation Preview (Sample)
                </div>
                <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                  &ldquo;{SAMPLE_AUDIT_REPORT.aiSummary.headline}&rdquo;
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/report/demo">
                  <Button variant="primary" size="lg">
                    Explore Full Sample Report
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="secondary" size="lg">
                    Talk to an Expert
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <DarkCard className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                      Illustrative Sample Report
                    </span>
                    <p className="mt-1 text-base sm:text-lg font-semibold text-white truncate">
                      {SAMPLE_AUDIT_REPORT.targetUrl}
                    </p>
                  </div>
                  <ScoreGauge
                    score={SAMPLE_AUDIT_REPORT.overallScore}
                    size={112}
                    strokeWidth={9}
                    theme="dark"
                  />
                </div>

                {/* 5 Category Score Tiles */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {SAMPLE_AUDIT_REPORT.categories.map((cat) => {
                    const barColor =
                      cat.score >= 80
                        ? "bg-emerald-400"
                        : cat.score >= 60
                          ? "bg-violet-400"
                          : "bg-amber-400";
                    return (
                      <div
                        key={cat.key}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-center transition-colors hover:border-violet-400/35 hover:bg-white/[0.05]"
                      >
                        <p className="text-xl font-bold text-white tabular-nums">
                          {cat.score}
                        </p>
                        <p className="text-xs text-slate-300 mt-1 truncate">
                          {cat.label}
                        </p>
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${cat.score}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Top 3 Preview Issues */}
                <div className="space-y-3">
                  {SAMPLE_AUDIT_REPORT.topIssues.slice(0, 3).map((issue) => {
                    const sev = previewSeverityStyle(issue.severity);
                    const SevIcon = sev.icon;
                    return (
                      <Link
                        key={issue.id}
                        href="/report/demo"
                        className="group flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-violet-500/35 hover:bg-white/[0.05]"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <SevIcon
                            className={`h-4 w-4 shrink-0 mt-0.5 ${sev.iconColor}`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white group-hover:text-violet-200 transition-colors">
                              {issue.title}
                            </p>
                            <p className="text-xs font-mono text-slate-400 mt-1">
                              {issue.evidenceLabel}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${sev.pill}`}
                        >
                          {issue.severity}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </DarkCard>
            </div>
          </div>
        </div>
      </section>

      {/* Website Improvement Services */}
      <section className="border-t border-white/10 bg-[#080d22] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center space-y-4">
            <Badge variant="darkGlass">Done-For-You Engineering</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Need Experts to Fix What We Find?
            </h2>
            <p className="text-slate-300 text-base sm:text-lg">
              Our web design and development team turns audit findings into
              measurable speed, ranking, and conversion gains.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <DarkCard
                  key={service.title}
                  className="group h-full p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-500/40 hover:bg-white/[0.05]"
                >
                  <div>
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-500/15 text-violet-300 ring-1 ring-violet-400/30 transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                      {service.desc}
                    </p>
                  </div>
                  <Link
                    href={`/contact?service=${encodeURIComponent(service.serviceQuery)}`}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-400 hover:text-violet-300 transition-colors"
                  >
                    Request Service
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </DarkCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-12">
            <Badge variant="violet">FAQ</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Frequently Asked Questions
            </h2>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* Final Conversion CTA */}
      <section className="pb-24 pt-4">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-900/40 via-[#0e1535] to-purple-900/30 p-8 sm:p-14 text-center shadow-2xl">
            <div className="mx-auto max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-3.5 py-1 text-xs sm:text-sm font-medium text-violet-200">
                <Wrench className="h-3.5 w-3.5" />
                Find Website Issues. Unlock Better Performance.
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Ready to See What Your Website Is Missing?
              </h2>
              <p className="text-slate-200 text-base sm:text-lg leading-relaxed">
                Run a free instant audit or speak directly with our web
                development specialists for a tailored improvement roadmap.
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-3">
                <Link href="/#scanner" className="w-full sm:w-auto">
                  <Button size="lg" variant="primary" className="w-full sm:w-auto">
                    Scan My Website Free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/contact" className="w-full sm:w-auto">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                    <CheckCircle2 className="h-4 w-4 text-violet-400" />
                    Request Consultation
                  </Button>
                </Link>
                <Link href="/contact?channel=whatsapp" className="w-full sm:w-auto">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto border-emerald-500/30 hover:bg-emerald-500/10">
                    <MessageCircle className="h-4 w-4 text-emerald-400" />
                    WhatsApp Enquiry
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
