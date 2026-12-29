"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  MessageSquare,
  Send,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  leadSubmitSchema,
  REQUESTED_SERVICES,
} from "@/lib/validation/schemas";

type FieldErrors = Partial<Record<keyof typeof INITIAL_FORM, string>>;

const INITIAL_FORM = {
  fullName: "",
  businessName: "",
  websiteUrl: "",
  email: "",
  whatsappNumber: "",
  requiredService: "Website speed optimization" as (typeof REQUESTED_SERVICES)[number],
  message: "",
};

export function ContactFormClient() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") || "";
  const initialServiceParam = searchParams.get("service") || "";
  const auditReportId = searchParams.get("auditId") || null;
  const isWhatsappChannel = searchParams.get("channel") === "whatsapp";

  const matchedService =
    REQUESTED_SERVICES.find(
      (s) => s.toLowerCase() === initialServiceParam.toLowerCase()
    ) ?? "Website speed optimization";

  const [form, setForm] = React.useState({
    ...INITIAL_FORM,
    websiteUrl: initialUrl,
    requiredService: matchedService,
  });

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const parsed = leadSubmitSchema.safeParse({
      ...form,
      auditReportId,
    });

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
        body: JSON.stringify({
          ...form,
          auditReportId,
        }),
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
              engineering team will review your site and reply with a practical
              improvement plan.
            </p>
          </div>

          <Card className="p-5 space-y-4 bg-slate-50/70">
            <h2 className="text-sm font-semibold text-slate-900">
              What happens next?
            </h2>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                <span>
                  Manual review of your speed, SEO, and conversion bottlenecks.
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
                enquiry for{" "}
                <span className="font-semibold">{form.businessName}</span> has
                been saved. Our team will reach out via email or WhatsApp
                shortly.
              </p>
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
                    Full Name *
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
                    Business Name *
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
                  {errors.businessName && (
                    <p className="text-xs text-rose-600">
                      {errors.businessName}
                    </p>
                  )}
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
                    Email Address *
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
                    WhatsApp Number *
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

              <div className="space-y-1.5">
                <label
                  htmlFor="message"
                  className="text-xs font-semibold text-slate-700"
                >
                  Project Details / Message *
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
                {submitting ? "Submitting Request..." : "Request Free Consultation"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
