"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Users,
  Sparkles,
  Inbox,
  Settings,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { LEAD_STATUSES } from "@/lib/validation/schemas";
import type {
  AuditReportRow,
  LeadRow,
  LeadStatus,
  SiteSettingsRow,
} from "@/types/database";

interface DashboardStatsResponse {
  stats: {
    totalLeads: number;
    newEnquiries: number;
    totalSavedScans: number;
  };
  aiStats?: {
    dailyAiUsage: number;
    totalRecommendations: number;
    failedGenerations: number;
    totalTokens: number;
    lastGenerationStatus: string | null;
  };
  recentLeads: LeadRow[];
  recentAudits: Pick<
    AuditReportRow,
    "id" | "target_url" | "scan_status" | "overall_score" | "created_at"
  >[];
  settings: SiteSettingsRow | null;
}

function statusBadgeVariant(status: LeadStatus) {
  switch (status) {
    case "New":
      return "violet";
    case "Contacted":
      return "medium";
    case "In Progress":
      return "high";
    case "Converted":
      return "success";
    case "Closed":
      return "neutral";
  }
}

export function AdminDashboardClient({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [data, setData] = React.useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Settings form state
  const [publicScannerEnabled, setPublicScannerEnabled] = React.useState(true);
  const [aiEnabled, setAiEnabled] = React.useState(true);
  const [dailyScanLimit, setDailyScanLimit] = React.useState("250");
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [companyEmail, setCompanyEmail] = React.useState("");
  const [geminiModel, setGeminiModel] = React.useState("gemini-helium");
  const [dailyAiLimit, setDailyAiLimit] = React.useState("150");
  const [savingSettings, setSavingSettings] = React.useState(false);
  const [settingsMessage, setSettingsMessage] = React.useState<string | null>(
    null
  );
  const [settingsError, setSettingsError] = React.useState<string | null>(null);

  const [updatingLeadId, setUpdatingLeadId] = React.useState<string | null>(
    null
  );

  const loadDashboard = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) {
        throw new Error("Failed to load admin dashboard data.");
      }
      const json = (await res.json()) as DashboardStatsResponse;
      setData(json);
      setError(null);

      if (json.settings) {
        setPublicScannerEnabled(json.settings.public_scanner_enabled);
        setAiEnabled(json.settings.ai_recommendations_enabled);
        setDailyScanLimit(String(json.settings.daily_scan_limit));
        setWhatsappNumber(json.settings.whatsapp_number);
        setCompanyEmail(json.settings.company_email);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Supabase backend."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/stats", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        if (!res.ok) {
          throw new Error("Failed to load admin dashboard data.");
        }
        const json = (await res.json()) as DashboardStatsResponse;
        if (!active) return;
        setData(json);
        if (json.settings) {
          setPublicScannerEnabled(json.settings.public_scanner_enabled);
          setAiEnabled(json.settings.ai_recommendations_enabled);
          setDailyScanLimit(String(json.settings.daily_scan_limit));
          setWhatsappNumber(json.settings.whatsapp_number);
          setCompanyEmail(json.settings.company_email);
          setGeminiModel(json.settings.gemini_model || "gemini-helium");
          setDailyAiLimit(String(json.settings.daily_ai_limit ?? 150));
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to Supabase backend."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLeadStatusChange(leadId: string, nextStatus: LeadStatus) {
    setUpdatingLeadId(leadId);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_status: nextStatus }),
      });

      if (!res.ok) {
        throw new Error("Unable to update lead status.");
      }

      const { lead } = (await res.json()) as { lead: LeadRow };
      setData((prev) => {
        if (!prev) return prev;
        const updatedLeads = prev.recentLeads.map((l) =>
          l.id === lead.id ? lead : l
        );
        const newCount = updatedLeads.filter(
          (l) => l.lead_status === "New"
        ).length;
        return {
          ...prev,
          stats: { ...prev.stats, newEnquiries: newCount },
          recentLeads: updatedLeads,
        };
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update lead status."
      );
    } finally {
      setUpdatingLeadId(null);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsMessage(null);
    setSettingsError(null);
    setSavingSettings(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          public_scanner_enabled: publicScannerEnabled,
          ai_recommendations_enabled: aiEnabled,
          daily_scan_limit: Number(dailyScanLimit),
          whatsapp_number: whatsappNumber.trim(),
          company_email: companyEmail.trim(),
          gemini_model: geminiModel,
          daily_ai_limit: Number(dailyAiLimit),
        }),
      });

      const payload = (await res.json()) as {
        settings?: SiteSettingsRow;
        error?: string;
      };

      if (!res.ok || !payload.settings) {
        setSettingsError(payload.error || "Unable to save settings.");
        return;
      }

      setData((prev) =>
        prev ? { ...prev, settings: payload.settings ?? null } : prev
      );
      setSettingsMessage("Settings saved to Supabase.");
    } catch {
      setSettingsError("Network error while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 flex items-center justify-center gap-3 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
        Loading admin console...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Admin Console
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as <span className="font-medium">{adminEmail}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/report/demo">
            <Button variant="outlineLight" size="sm">
              Sample Report
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Button variant="dark" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <Button variant="outlineLight" size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Leads",
            value: String(data?.stats.totalLeads ?? 0),
            icon: Users,
          },
          {
            label: "New Enquiries",
            value: String(data?.stats.newEnquiries ?? 0),
            icon: Inbox,
          },
          {
            label: "Total Saved Scans",
            value: String(data?.stats.totalSavedScans ?? 0),
            icon: Activity,
          },
          {
            label: "AI Recommendations",
            value: aiEnabled ? "Enabled" : "Disabled",
            icon: Sparkles,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {stat.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </Card>
          );
        })}
      </div>

      {/* Leads + Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Leads
            </h2>
            <Badge variant="neutral">
              {data?.recentLeads.length ?? 0} Loaded
            </Badge>
          </div>

          {!data?.recentLeads.length ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No consultation enquiries yet. Submissions from{" "}
              <Link href="/contact" className="text-violet-600 underline">
                /contact
              </Link>{" "}
              will appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                    <th className="pb-3 pr-4 font-medium">Business</th>
                    <th className="pb-3 pr-4 font-medium">Service</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 font-medium">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-slate-900">
                          {lead.business_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {lead.customer_name} • {lead.email}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        {lead.requested_service}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={statusBadgeVariant(lead.lead_status)}>
                          {lead.lead_status}
                        </Badge>
                      </td>
                      <td className="py-3.5">
                        <select
                          aria-label={`Status for ${lead.business_name}`}
                          value={lead.lead_status}
                          disabled={updatingLeadId === lead.id}
                          onChange={(e) =>
                            void handleLeadStatusChange(
                              lead.id,
                              e.target.value as LeadStatus
                            )
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Platform Settings */}
        <Card className="lg:col-span-5 p-6">
          <div className="flex items-center gap-2 mb-5">
            <Settings className="h-4 w-4 text-violet-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Platform Settings
            </h2>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Public Scanner
                </p>
                <p className="text-xs text-slate-500">
                  Enable or pause public scanning
                </p>
              </div>
              <Switch
                checked={publicScannerEnabled}
                onCheckedChange={setPublicScannerEnabled}
                aria-label="Toggle public scanner"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  AI Recommendations
                </p>
                <p className="text-xs text-slate-500">
                  Enable Gemini summaries on reports
                </p>
              </div>
              <Switch
                checked={aiEnabled}
                onCheckedChange={setAiEnabled}
                aria-label="Toggle AI recommendations"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="dailyScanLimit"
                className="text-xs font-semibold text-slate-700"
              >
                Daily Scan Limit
              </label>
              <Input
                id="dailyScanLimit"
                type="number"
                min={1}
                max={100000}
                value={dailyScanLimit}
                onChange={(e) => setDailyScanLimit(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="geminiModel"
                  className="text-xs font-semibold text-slate-700"
                >
                  Gemini Model
                </label>
                <select
                  id="geminiModel"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="gemini-helium">gemini-helium</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                  <option value="gemini-4-neon">gemini-4-neon</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="dailyAiLimit"
                  className="text-xs font-semibold text-slate-700"
                >
                  Daily AI Limit
                </label>
                <Input
                  id="dailyAiLimit"
                  type="number"
                  min={1}
                  max={50000}
                  value={dailyAiLimit}
                  onChange={(e) => setDailyAiLimit(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="whatsappNumber"
                  className="text-xs font-semibold text-slate-700"
                >
                  WhatsApp Number
                </label>
                <Input
                  id="whatsappNumber"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="+1 555 019 4800"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="companyEmail"
                  className="text-xs font-semibold text-slate-700"
                >
                  Company Contact Email
                </label>
                <Input
                  id="companyEmail"
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  placeholder="contact@sitecheck.ai"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={savingSettings}
            >
              {savingSettings ? "Saving..." : "Save Settings"}
            </Button>

            {settingsMessage && (
              <p
                role="status"
                className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {settingsMessage}
              </p>
            )}
            {settingsError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {settingsError}
              </p>
            )}
          </form>
        </Card>
      </div>

      {/* AI Usage & Telemetry */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Gemini AI Usage &amp; Controls
          </h2>
          <Badge variant="neutral">
            Prompt {data?.settings?.ai_prompt_version ?? "v1.0.0"}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            { label: "Daily AI Usage", val: data?.aiStats?.dailyAiUsage ?? 0 },
            {
              label: "Total Generated",
              val: data?.aiStats?.totalRecommendations ?? 0,
            },
            { label: "Failed Runs", val: data?.aiStats?.failedGenerations ?? 0 },
            {
              label: "Total Tokens",
              val: (data?.aiStats?.totalTokens ?? 0).toLocaleString(),
            },
            {
              label: "Last Status",
              val: data?.aiStats?.lastGenerationStatus ?? "None",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
            >
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="mt-1 text-lg font-bold text-slate-900 capitalize">
                {item.val}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Saved Audit Reports */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Saved Audit Reports
          </h2>
          <Badge variant="neutral">
            {data?.recentAudits.length ?? 0} Records
          </Badge>
        </div>

        {!data?.recentAudits.length ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No saved audit scans yet. The live scanning engine connects in M3.
          </p>
        ) : (
          <div className="space-y-2.5">
            {data.recentAudits.map((audit) => (
              <div
                key={audit.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 text-sm"
              >
                <span className="font-medium text-slate-900 truncate">
                  {audit.target_url}
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <Badge variant="neutral" className="capitalize">
                    {audit.scan_status}
                  </Badge>
                  <span className="font-bold text-slate-900">
                    {audit.overall_score !== null
                      ? `${audit.overall_score}/100`
                      : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
