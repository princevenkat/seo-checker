"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Users,
  Sparkles,
  BarChart3,
  Settings,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DemoBanner } from "@/components/demo-banner";
import {
  DEMO_ADMIN_LEADS,
  DEMO_ADMIN_SCANS,
  DEMO_SCAN_USAGE_SERIES,
  type DemoLead,
} from "@/lib/demo-data";

function leadStatusBadge(status: DemoLead["status"]) {
  switch (status) {
    case "new":
      return "violet";
    case "contacted":
      return "medium";
    case "qualified":
      return "high";
    case "converted":
      return "success";
  }
}

export function AdminPreviewClient() {
  const [freeScannerEnabled, setFreeScannerEnabled] = React.useState(true);
  const [aiEnabled, setAiEnabled] = React.useState(true);
  const [maxDailyScans, setMaxDailyScans] = React.useState("250");
  const [whatsappNumber, setWhatsappNumber] = React.useState("+1 555 019 4800");
  const [contactEmail, setContactEmail] = React.useState("hello@sitecheck-demo.ai");
  const [savedNotice, setSavedNotice] = React.useState(false);

  const maxSeriesValue = Math.max(...DEMO_SCAN_USAGE_SERIES.map((d) => d.scans));

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavedNotice(true);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <DemoBanner
        theme="light"
        message="Admin Dashboard Frontend Preview (M1): All metrics, leads, scans, and settings toggles below are demonstration-only. Authentication & Supabase persistence arrive in M7."
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Admin Console Preview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor website scans, manage consultation enquiries, and configure
            platform controls.
          </p>
        </div>
        <Link href="/report/demo">
          <Button variant="outlineLight" size="sm">
            View Sample Report
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Scans (Demo)",
            value: "1,482",
            delta: "+14% this week",
            icon: Activity,
          },
          {
            label: "Total Enquiries (Demo)",
            value: "94",
            delta: "6.3% conversion rate",
            icon: Users,
          },
          {
            label: "Avg. Health Score",
            value: "66 / 100",
            delta: "Across sample domains",
            icon: BarChart3,
          },
          {
            label: "AI Recommendations",
            value: aiEnabled ? "Enabled" : "Paused",
            delta: "Demo toggle state",
            icon: Sparkles,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {stat.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
              <p className="text-xs text-slate-500">{stat.delta}</p>
            </Card>
          );
        })}
      </div>

      {/* Scan Usage Chart + Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Weekly Scan Usage (Demo)
              </h2>
              <p className="text-xs text-slate-500">
                Illustrative 7-day scan volume distribution
              </p>
            </div>
            <Badge variant="neutral">Last 7 Days</Badge>
          </div>

          <div className="flex h-52 items-end justify-between gap-3 pt-4">
            {DEMO_SCAN_USAGE_SERIES.map((item) => {
              const heightPct = Math.round((item.scans / maxSeriesValue) * 100);
              return (
                <div
                  key={item.day}
                  className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[11px] font-mono text-slate-500">
                    {item.scans}
                  </span>
                  <div className="w-full max-w-[44px] rounded-t-lg bg-slate-100 h-36 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-violet-600 to-purple-500 transition-all duration-300"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Demo Settings Panel */}
        <Card className="lg:col-span-5 p-6">
          <div className="flex items-center gap-2 mb-5">
            <Settings className="h-4 w-4 text-violet-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Platform Settings (Demo)
            </h2>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Free Public Scanner
                </p>
                <p className="text-xs text-slate-500">
                  Allow visitors to run scans without login
                </p>
              </div>
              <Switch
                checked={freeScannerEnabled}
                onCheckedChange={(val) => {
                  setFreeScannerEnabled(val);
                  setSavedNotice(false);
                }}
                aria-label="Toggle free public scanner"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  AI Recommendations
                </p>
                <p className="text-xs text-slate-500">
                  Generate Gemini summaries on audit reports
                </p>
              </div>
              <Switch
                checked={aiEnabled}
                onCheckedChange={(val) => {
                  setAiEnabled(val);
                  setSavedNotice(false);
                }}
                aria-label="Toggle AI recommendations"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="maxDailyScans" className="text-xs font-semibold text-slate-700">
                Maximum Daily Scans
              </label>
              <Input
                id="maxDailyScans"
                type="number"
                min={1}
                value={maxDailyScans}
                onChange={(e) => {
                  setMaxDailyScans(e.target.value);
                  setSavedNotice(false);
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="whatsappContact" className="text-xs font-semibold text-slate-700">
                  WhatsApp Number
                </label>
                <Input
                  id="whatsappContact"
                  value={whatsappNumber}
                  onChange={(e) => {
                    setWhatsappNumber(e.target.value);
                    setSavedNotice(false);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="companyEmail" className="text-xs font-semibold text-slate-700">
                  Company Contact Email
                </label>
                <Input
                  id="companyEmail"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    setSavedNotice(false);
                  }}
                />
              </div>
            </div>

            <Button type="submit" variant="dark" className="w-full">
              Preview Settings Update (Demo)
            </Button>

            {savedNotice && (
              <p
                role="status"
                className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                Demo state updated in browser memory only (not persisted).
              </p>
            )}
          </form>
        </Card>
      </div>

      {/* Recent Leads & Recent Scans */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Leads (Demo)
            </h2>
            <Badge variant="neutral">{DEMO_ADMIN_LEADS.length} Sample Leads</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="pb-3 pr-4 font-medium">Business</th>
                  <th className="pb-3 pr-4 font-medium">Service</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 font-medium">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DEMO_ADMIN_LEADS.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-900">{lead.businessName}</p>
                      <p className="text-xs text-slate-500">{lead.customerName}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-600">
                      {lead.service}
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge
                        variant={leadStatusBadge(lead.status)}
                        className="capitalize"
                      >
                        {lead.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {lead.createdAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Website Scans (Demo)
            </h2>
            <Badge variant="neutral">Sample Feed</Badge>
          </div>
          <div className="space-y-3">
            {DEMO_ADMIN_SCANS.map((scan) => (
              <div
                key={scan.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {scan.domain}
                  </p>
                  <p className="text-xs text-slate-500">
                    Top risk: {scan.topCategoryRisk} • {scan.scannedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-sm font-bold text-slate-900">
                    {scan.score}/100
                  </span>
                  <Link
                    href={`/report/demo?url=${encodeURIComponent(`https://${scan.domain}`)}`}
                    className="text-xs font-semibold text-violet-600 hover:text-violet-700"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
