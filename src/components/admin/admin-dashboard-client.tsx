"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Users,
  Inbox,
  Settings,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Search,
  TrendingUp,
  Award,
  Target,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { LEAD_SOURCES, LEAD_STATUSES } from "@/lib/validation/schemas";
import type {
  AuditReportRow,
  LeadPriorityLabel,
  LeadRow,
  LeadStatus,
  SiteSettingsRow,
} from "@/types/database";

interface DashboardStatsResponse {
  stats: {
    totalLeads: number;
    newEnquiries: number;
    qualifiedLeads?: number;
    wonProjects?: number;
    totalSavedScans: number;
    conversionRate?: number;
  };
  analytics?: {
    leadSourceDistribution: { source: string; count: number }[];
    monthlyEnquiryTrends: { month: string; count: number }[];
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
    case "Qualified":
      return "high";
    case "Proposal Sent":
      return "low";
    case "Won":
      return "success";
    case "Lost":
      return "neutral";
  }
}

function priorityBadgeVariant(label: LeadPriorityLabel) {
  switch (label) {
    case "High":
      return "critical";
    case "Medium":
      return "medium";
    default:
      return "neutral";
  }
}

export function AdminDashboardClient({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [data, setData] = React.useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // CRM Search, Filter, Sort & Pagination
  const [leadsList, setLeadsList] = React.useState<LeadRow[]>([]);
  const [leadsTotal, setLeadsTotal] = React.useState(0);
  const [leadsPage, setLeadsPage] = React.useState(1);
  const [leadsTotalPages, setLeadsTotalPages] = React.useState(1);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [sourceFilter, setSourceFilter] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"newest" | "oldest" | "priority">("newest");
  const [leadsLoading, setLeadsLoading] = React.useState(false);

  // Selected Lead Detail Drawer
  const [selectedLead, setSelectedLead] = React.useState<LeadRow | null>(null);
  const [adminNotesDraft, setAdminNotesDraft] = React.useState("");
  const [followUpDraft, setFollowUpDraft] = React.useState("");
  const [contactNoteDraft, setContactNoteDraft] = React.useState("");
  const [savingLeadDetails, setSavingLeadDetails] = React.useState(false);

  // Settings form state
  const [publicScannerEnabled, setPublicScannerEnabled] = React.useState(true);
  const [aiEnabled, setAiEnabled] = React.useState(true);
  const [dailyScanLimit, setDailyScanLimit] = React.useState("250");
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [companyEmail, setCompanyEmail] = React.useState("");
  const [geminiModel, setGeminiModel] = React.useState("gemini-helium");
  const [dailyAiLimit, setDailyAiLimit] = React.useState("150");
  const [savingSettings, setSavingSettings] = React.useState(false);
  const [settingsMessage, setSettingsMessage] = React.useState<string | null>(null);
  const [settingsError, setSettingsError] = React.useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = React.useState<string | null>(null);

  const fetchFilteredLeads = React.useCallback(
    async (opts?: { page?: number }) => {
      setLeadsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(opts?.page ?? leadsPage),
          pageSize: "10",
          sort: sortBy,
        });
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        if (statusFilter) params.set("status", statusFilter);
        if (sourceFilter) params.set("source", sourceFilter);

        const res = await fetch(`/api/admin/leads?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = (await res.json()) as {
            leads: LeadRow[];
            pagination: { page: number; total: number; totalPages: number };
          };
          setLeadsList(json.leads ?? []);
          setLeadsTotal(json.pagination?.total ?? 0);
          setLeadsPage(json.pagination?.page ?? 1);
          setLeadsTotalPages(json.pagination?.totalPages ?? 1);
        }
      } finally {
        setLeadsLoading(false);
      }
    },
    [leadsPage, sortBy, searchQuery, statusFilter, sourceFilter]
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
      setLeadsList(json.recentLeads ?? []);
      setLeadsTotal(json.stats.totalLeads ?? 0);
      setError(null);

      if (json.settings) {
        setPublicScannerEnabled(json.settings.public_scanner_enabled);
        setAiEnabled(json.settings.ai_recommendations_enabled);
        setDailyScanLimit(String(json.settings.daily_scan_limit));
        setWhatsappNumber(json.settings.whatsapp_number);
        setCompanyEmail(json.settings.company_email);
        setGeminiModel(json.settings.gemini_model || "gemini-helium");
        setDailyAiLimit(String(json.settings.daily_ai_limit ?? 150));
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
        setLeadsList(json.recentLeads ?? []);
        setLeadsTotal(json.stats.totalLeads ?? 0);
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

  function openLeadDrawer(lead: LeadRow) {
    setSelectedLead(lead);
    setAdminNotesDraft(lead.admin_notes ?? "");
    setFollowUpDraft(
      lead.next_follow_up_at ? lead.next_follow_up_at.slice(0, 10) : ""
    );
    setContactNoteDraft("");
  }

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
      setLeadsList((prev) => prev.map((l) => (l.id === lead.id ? lead : l)));
      if (selectedLead?.id === lead.id) {
        setSelectedLead(lead);
      }
      void loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update lead status."
      );
    } finally {
      setUpdatingLeadId(null);
    }
  }

  async function handleSaveLeadDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLead) return;
    setSavingLeadDetails(true);
    try {
      const res = await fetch(`/api/admin/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_notes: adminNotesDraft,
          next_follow_up_at: followUpDraft
            ? new Date(`${followUpDraft}T09:00:00.000Z`).toISOString()
            : null,
          contact_note: contactNoteDraft.trim() || undefined,
          contact_type: "note",
        }),
      });
      if (!res.ok) throw new Error("Unable to save lead details.");
      const { lead } = (await res.json()) as { lead: LeadRow };
      setSelectedLead(lead);
      setLeadsList((prev) => prev.map((l) => (l.id === lead.id ? lead : l)));
      setContactNoteDraft("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save lead details."
      );
    } finally {
      setSavingLeadDetails(false);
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

  const monthlyTrends = data?.analytics?.monthlyEnquiryTrends ?? [];
  const maxTrend = Math.max(1, ...monthlyTrends.map((m) => m.count));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Admin Console &amp; CRM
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

      {/* Conversion & Platform KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: "Total Scans",
            value: String(data?.stats.totalSavedScans ?? 0),
            icon: Activity,
          },
          {
            label: "Total Enquiries",
            value: String(data?.stats.totalLeads ?? 0),
            icon: Users,
          },
          {
            label: "New Leads",
            value: String(data?.stats.newEnquiries ?? 0),
            icon: Inbox,
          },
          {
            label: "Qualified",
            value: String(data?.stats.qualifiedLeads ?? 0),
            icon: Target,
          },
          {
            label: "Won Projects",
            value: String(data?.stats.wonProjects ?? 0),
            icon: Award,
          },
          {
            label: "Conversion Rate",
            value: `${data?.stats.conversionRate ?? 0}%`,
            icon: TrendingUp,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {stat.label}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            </Card>
          );
        })}
      </div>

      {/* Conversion Analytics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Enquiry Trends (6 Months)
            </h2>
            <Badge variant="neutral">Live DB</Badge>
          </div>
          <div className="flex h-40 items-end justify-between gap-3 pt-2">
            {monthlyTrends.map((m) => {
              const pct = Math.round((m.count / maxTrend) * 100);
              return (
                <div
                  key={m.month}
                  className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end"
                >
                  <span className="text-xs font-mono text-slate-600">
                    {m.count}
                  </span>
                  <div className="w-full max-w-[40px] rounded-t-lg bg-slate-100 h-24 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-violet-600 to-purple-500"
                      style={{ height: `${m.count > 0 ? Math.max(10, pct) : 0}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-5 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Lead Source Distribution
          </h2>
          {!data?.analytics?.leadSourceDistribution.length ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No lead source records yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.analytics.leadSourceDistribution.map((src) => (
                <div
                  key={src.source}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-700 capitalize">
                    {src.source.replace(/_/g, " ")}
                  </span>
                  <Badge variant="violet">{src.count}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Leads CRM + Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 p-6 space-y-4 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Lead CRM Pipeline
              </h2>
              <p className="text-xs text-slate-500">
                {leadsTotal} total enquiry record(s)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  placeholder="Search name, email, URL..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void fetchFilteredLeads({ page: 1 });
                    }
                  }}
                  className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800"
                />
              </div>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
              >
                <option value="">All Statuses</option>
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by source"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
              >
                <option value="">All Sources</option>
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              <select
                aria-label="Sort leads"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "newest" | "oldest" | "priority")
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
              >
                <option value="newest">Newest</option>
                <option value="priority">Highest Priority</option>
                <option value="oldest">Oldest</option>
              </select>
              <Button
                variant="outlineLight"
                size="sm"
                onClick={() => void fetchFilteredLeads({ page: 1 })}
                disabled={leadsLoading}
              >
                Apply
              </Button>
            </div>
          </div>

          {!leadsList.length ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No matching leads found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                    <th className="pb-3 pr-3 font-medium">Lead</th>
                    <th className="pb-3 pr-3 font-medium">Priority</th>
                    <th className="pb-3 pr-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leadsList.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3">
                        <p className="font-medium text-slate-900">
                          {lead.business_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {lead.customer_name} • {lead.email}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {lead.requested_service} • {lead.lead_source?.replace(/_/g, " ")}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <Badge variant={priorityBadgeVariant(lead.priority_label ?? "Medium")}>
                          {lead.priority_label ?? "Medium"} ({lead.priority_score ?? 0})
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-3">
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
                      <td className="py-3.5">
                        <Button
                          variant="outlineLight"
                          size="sm"
                          onClick={() => openLeadDrawer(lead)}
                        >
                          Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {leadsTotalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                Page {leadsPage} of {leadsTotalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outlineLight"
                  size="sm"
                  disabled={leadsPage <= 1 || leadsLoading}
                  onClick={() => void fetchFilteredLeads({ page: leadsPage - 1 })}
                >
                  Previous
                </Button>
                <Button
                  variant="outlineLight"
                  size="sm"
                  disabled={leadsPage >= leadsTotalPages || leadsLoading}
                  onClick={() => void fetchFilteredLeads({ page: leadsPage + 1 })}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Platform Settings */}
        <Card className="lg:col-span-4 p-6">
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
                  Company Email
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

      {/* Selected Lead Detail Panel */}
      {selectedLead && (
        <Card className="p-6 border-violet-200 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedLead.business_name} ({selectedLead.customer_name})
                </h2>
                <Badge variant={statusBadgeVariant(selectedLead.lead_status)}>
                  {selectedLead.lead_status}
                </Badge>
                <Badge variant={priorityBadgeVariant(selectedLead.priority_label ?? "Medium")}>
                  {selectedLead.priority_label} ({selectedLead.priority_score}/100)
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                {selectedLead.priority_reason}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLead(null)}
              aria-label="Close lead details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">Website:</span>{" "}
                  <span className="font-medium text-slate-900 break-all">
                    {selectedLead.website_url}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Phone/WhatsApp:</span>{" "}
                  <span className="font-medium text-slate-900">
                    {selectedLead.whatsapp_number}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Preferred Contact:</span>{" "}
                  <span className="font-medium text-slate-900">
                    {selectedLead.preferred_contact_method}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Callback Requested:</span>{" "}
                  <span className="font-medium text-slate-900">
                    {selectedLead.requested_callback ? "Yes" : "No"}
                  </span>
                </div>
              </div>

              {selectedLead.audit_report_id && (
                <Link
                  href={`/report/${selectedLead.audit_report_id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-700"
                >
                  Open Linked Audit Report
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400 mb-1">
                  Customer Message
                </p>
                <p className="rounded-xl bg-slate-50 p-3 text-xs sm:text-sm text-slate-700">
                  {selectedLead.message}
                </p>
              </div>

              {Array.isArray(selectedLead.selected_issues) &&
                selectedLead.selected_issues.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400 mb-1.5">
                      Selected Audit Issues ({selectedLead.selected_issues.length})
                    </p>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {selectedLead.selected_issues.map((iss) => (
                        <li key={iss.id}>
                          • [{iss.severity.toUpperCase()}] {iss.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>

            <form onSubmit={handleSaveLeadDetails} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="nextFollowUp"
                  className="text-xs font-semibold text-slate-700"
                >
                  Next Follow-Up Date
                </label>
                <Input
                  id="nextFollowUp"
                  type="date"
                  value={followUpDraft}
                  onChange={(e) => setFollowUpDraft(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="adminNotes"
                  className="text-xs font-semibold text-slate-700"
                >
                  Internal Notes
                </label>
                <Textarea
                  id="adminNotes"
                  value={adminNotesDraft}
                  onChange={(e) => setAdminNotesDraft(e.target.value)}
                  placeholder="Private internal notes..."
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contactNote"
                  className="text-xs font-semibold text-slate-700"
                >
                  Log Contact Activity (Optional)
                </label>
                <Input
                  id="contactNote"
                  value={contactNoteDraft}
                  onChange={(e) => setContactNoteDraft(e.target.value)}
                  placeholder="e.g., Called client on WhatsApp, sent proposal..."
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={savingLeadDetails}
              >
                {savingLeadDetails ? "Saving..." : "Save Notes & Follow-Up"}
              </Button>

              {Array.isArray(selectedLead.contact_history) &&
                selectedLead.contact_history.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                      Contact History
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs text-slate-600">
                      {selectedLead.contact_history
                        .slice()
                        .reverse()
                        .map((ev, i) => (
                          <div
                            key={i}
                            className="rounded-lg bg-slate-50 px-3 py-1.5"
                          >
                            <span className="font-medium text-slate-800">
                              {new Date(ev.at).toLocaleString()}
                            </span>{" "}
                            ({ev.by}): {ev.note}
                          </div>
                        ))}
                    </div>
                  </div>
                )}
            </form>
          </div>
        </Card>
      )}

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
            No saved audit scans yet.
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
                  <Link
                    href={`/report/${audit.id}`}
                    className="text-xs font-semibold text-violet-600 hover:text-violet-700"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
