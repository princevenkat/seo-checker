"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  MessageSquare,
  Send,
  ShieldCheck,
  AlertCircle,
  MessageCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  LEAD_SOURCES,
  leadSubmitSchema,
  PREFERRED_CONTACT_METHODS,
  REQUESTED_SERVICES,
} from "@/lib/validation/schemas";
import { buildWhatsAppEnquiryUrl } from "@/lib/leads/whatsapp";
import type { AuditIssueRow, SelectedLeadIssue } from "@/types/database";

type FieldErrors = Partial<Record<keyof typeof INITIAL_FORM, string>>;

const INITIAL_FORM = {
  fullName: "",
  businessName: "",
  websiteUrl: "",
  email: "",
  whatsappNumber: "",
  requiredService:
    "Website speed optimization" as (typeof REQUESTED_SERVICES)[number],
  preferredContactMethod:
    "Any" as (typeof PREFERRED_CONTACT_METHODS)[number],
  requestedCallback: false,
  message: "",
};

export function ContactFormClient() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") || "";
  const initialServiceParam = searchParams.get("service") || "";
  const auditReportId = searchParams.get("auditId") || null;
  const preselectedIssueId = searchParams.get("issueId") || null;
  const sourceParam = searchParams.get("source") || "";
  const isWhatsappChannel = searchParams.get("channel") === "whatsapp";

  const leadSource =
    LEAD_SOURCES.find((s) => s === sourceParam) ??
    (auditReportId ? "report_page" : "contact_page");

  const matchedService =
    REQUESTED_SERVICES.find(
      (s) => s.toLowerCase() === initialServiceParam.toLowerCase()
    ) ?? "Website speed optimization";

  const [form, setForm] = React.useState({
    ...INITIAL_FORM,
    websiteUrl: initialUrl,
    requiredService: matchedService,
    preferredContactMethod: (isWhatsappChannel ? "WhatsApp" : "Any") as (typeof PREFERRED_CONTACT_METHODS)[number],
  });

  const [auditIssues, setAuditIssues] = React.useState<SelectedLeadIssue[]>([]);
  const [selectedIssueIds, setSelectedIssueIds] = React.useState<string[]>([]);
  const [companyWhatsapp, setCompanyWhatsapp] = React.useState<string>("");

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.settings?.whatsapp_number) {
          setCompanyWhatsapp(data.settings.whatsapp_number);
        }
      })
      .catch(() => {});

    if (auditReportId) {
      fetch(`/api/scan/${auditReportId}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { report?: { target_url?: string; final_url?: string }; issues?: AuditIssueRow[] } | null) => {
          if (!active || !data) return;
          if (!initialUrl && (data.report?.final_url || data.report?.target_url)) {
            setForm((prev) => ({
              ...prev,
              websiteUrl:
                prev.websiteUrl ||
                data.report?.final_url ||
                data.report?.target_url ||
                "",
            }));
          }
          const mapped: SelectedLeadIssue[] = (data.issues ?? [])
            .slice(0, 8)
            .map((i) => ({
              id: i.id,
              title: i.title,
              severity: i.severity,
              category: i.category,
            }));
          setAuditIssues(mapped);

          if (preselectedIssueId && mapped.some((m) => m.id === preselectedIssueId)) {
            setSelectedIssueIds([preselectedIssueId]);
          } else {
            setSelectedIssueIds(mapped.slice(0, 3).map((m) => m.id));
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [auditReportId, initialUrl, preselectedIssueId]);

  function updateField<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (serverError) setServerError(null);
  }

  function toggleIssue(id: string) {
    setSelectedIssueIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const selectedIssuesPayload = auditIssues.filter((i) =>
    selectedIssueIds.includes(i.id)
  );

  const waLink = buildWhatsAppEnquiryUrl({
    whatsappNumber: companyWhatsapp,
    websiteUrl: form.websiteUrl || initialUrl,
    reportId: auditReportId,
    requestedService: form.requiredService,
    importantIssues: selectedIssuesPayload.map((i) => i.title),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const payloadToValidate = {
      ...form,
      auditReportId,
      selectedIssues: selectedIssuesPayload,
      leadSource,
    };

    const parsed = leadSubmitSchema.safeParse(payloadToValidate);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const pathKey = issue.path[0] as keyof FieldErrors;
        if (pathKey && !nextErrors[pathKey]) {
          nextErrors[pathKey] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadToValidate),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        leadId?: string;
        error?: string;
        issues?: { field: string; message: string }[];
      };

      if (!res.ok) {
        if (payload.issues?.length) {
          const apiErrors: FieldErrors = {};
          for (const issue of payload.issues) {
            const key = issue.field as keyof FieldErrors;
            if (!apiErrors[key]) apiErrors[key] = issue.message;
          }
          setErrors(apiErrors);
        }
        setServerError(
          payload.error || "Unable to submit your request. Please try again."
        );
        return;
      }

      setSubmittedId(payload.leadId ?? "submitted");
    } catch {
      setServerError(
        "Network error while submitting your request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
              <MessageSquare className="h-3.5 w-3.5" />
              {isWhatsappChannel
                ? "Priority WhatsApp Consultation"
                : "Expert Web Consultation"}
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Turn Audit Insights Into Real Business Growth
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Tell us about your website and goals. Our web design and
              engineering team will review your audit and reply with a practical
              improvement plan.
            </p>
          </div>

          {auditReportId && (
            <Card className="p-4 border-violet-200 bg-violet-50/70 space-y-1.5">
              <p className="text-xs font-semibold text-violet-800">
                Linked Audit Report
              </p>
              <p className="text-xs font-mono text-violet-700 break-all">
                {auditReportId}
              </p>
              <p className="text-xs text-slate-600">
                Your selected audit issues will be attached automatically so you
                do not need to re-explain them.
              </p>
            </Card>
          )}

          <Card className="p-5 space-y-4 bg-slate-50/70">
            <h2 className="text-sm font-semibold text-slate-900">
              What happens next?
            </h2>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                <span>
                  Senior engineering review of your speed, SEO, and security
                  findings.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                <span>
                  Clear action roadmap with timeline and transparent scope.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                <span>
                  Zero obligation—keep our recommendations even if you build
                  in-house.
                </span>
              </li>
            </ul>

            {waLink.isDirectWhatsApp && (
              <a
                href={waLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block pt-1"
              >
                <Button variant="outlineLight" className="w-full">
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  Chat Directly on WhatsApp
                </Button>
              </a>
            )}
          </Card>
        </div>

        <Card className="lg:col-span-7 p-6 sm:p-8">
          {submittedId ? (
            <div className="py-10 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Consultation Request Received
              </h2>
              <p className="mx-auto max-w-md text-sm text-slate-600">
                Thank you,{" "}
                <span className="font-semibold">{form.fullName}</span>. Your
                enquiry has been saved
                {selectedIssuesPayload.length > 0
                  ? ` with ${selectedIssuesPayload.length} selected audit issue(s)`
                  : ""}
                . Our team will reach out via {form.preferredContactMethod === "Any" ? "email or WhatsApp" : form.preferredContactMethod}{" "}
                shortly.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {waLink.isDirectWhatsApp && (
                  <a
                    href={waLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="primary">
                      <MessageCircle className="h-4 w-4" />
                      Send Details on WhatsApp
                    </Button>
                  </a>
                )}
                <Button
                  variant="outlineLight"
                  onClick={() => {
                    setSubmittedId(null);
                    setForm({
                      ...INITIAL_FORM,
                      websiteUrl: initialUrl,
                      requiredService: matchedService,
                    });
                  }}
                >
                  Submit Another Enquiry
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm text-rose-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="fullName"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Your Name *
                  </label>
                  <Input
                    id="fullName"
                    placeholder="Alex Morgan"
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    disabled={submitting}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-rose-600">{errors.fullName}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="businessName"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Business Name
                  </label>
                  <Input
                    id="businessName"
                    placeholder="Morgan Studio LLC"
                    value={form.businessName}
                    onChange={(e) =>
                      updateField("businessName", e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="websiteUrl"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Website URL *
                  </label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    placeholder="https://yourwebsite.com"
                    value={form.websiteUrl}
                    onChange={(e) => updateField("websiteUrl", e.target.value)}
                    disabled={submitting}
                  />
                  {errors.websiteUrl && (
                    <p className="text-xs text-rose-600">{errors.websiteUrl}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Business Email *
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="alex@company.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    disabled={submitting}
                  />
                  {errors.email && (
                    <p className="text-xs text-rose-600">{errors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="whatsappNumber"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Phone / WhatsApp *
                  </label>
                  <Input
                    id="whatsappNumber"
                    type="tel"
                    placeholder="+1 555 010 9988"
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      updateField("whatsappNumber", e.target.value)
                    }
                    disabled={submitting}
                  />
                  {errors.whatsappNumber && (
                    <p className="text-xs text-rose-600">
                      {errors.whatsappNumber}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="requiredService"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Required Service *
                  </label>
                  <select
                    id="requiredService"
                    value={form.requiredService}
                    onChange={(e) =>
                      updateField(
                        "requiredService",
                        e.target.value as (typeof REQUESTED_SERVICES)[number]
                      )
                    }
                    disabled={submitting}
                    className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    {REQUESTED_SERVICES.map((service) => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:items-center">
                <div className="space-y-1.5">
                  <label
                    htmlFor="preferredContactMethod"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Preferred Contact Method
                  </label>
                  <select
                    id="preferredContactMethod"
                    value={form.preferredContactMethod}
                    onChange={(e) =>
                      updateField(
                        "preferredContactMethod",
                        e.target.value as (typeof PREFERRED_CONTACT_METHODS)[number]
                      )
                    }
                    disabled={submitting}
                    className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    {PREFERRED_CONTACT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2.5 pt-4 sm:pt-5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.requestedCallback}
                    onChange={(e) =>
                      updateField("requestedCallback", e.target.checked)
                    }
                    className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  <span>Request a callback from a specialist</span>
                </label>
              </div>

              {auditIssues.length > 0 && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold text-slate-700">
                    Selected Audit Issues ({selectedIssueIds.length} selected)
                  </p>
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {auditIssues.map((issue) => (
                      <label
                        key={issue.id}
                        className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedIssueIds.includes(issue.id)}
                          onChange={() => toggleIssue(issue.id)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600"
                        />
                        <span className="flex-1 leading-snug">
                          {issue.title}
                        </span>
                        <Badge variant="neutral" className="capitalize text-[10px]">
                          {issue.severity}
                        </Badge>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="message"
                  className="text-xs font-semibold text-slate-700"
                >
                  Project Description *
                </label>
                <Textarea
                  id="message"
                  placeholder="Tell us what issues you'd like to fix or what results you're aiming for..."
                  value={form.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  disabled={submitting}
                />
                {errors.message && (
                  <p className="text-xs text-rose-600">{errors.message}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                <Send className="h-4 w-4" />
                {submitting
                  ? "Submitting Request..."
                  : "Request Free Consultation"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
