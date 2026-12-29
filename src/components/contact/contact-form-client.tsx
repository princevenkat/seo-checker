"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { CheckCircle2, MessageSquare, Send, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DemoBanner } from "@/components/demo-banner";
import { normalizeUrlInput } from "@/lib/utils";

const SERVICES = [
  "Website redesign",
  "Website development",
  "SEO optimization",
  "Website speed optimization",
  "Mobile responsiveness",
  "Website maintenance",
  "Other",
] as const;

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name."),
  businessName: z.string().trim().min(2, "Please enter your business name."),
  websiteUrl: z
    .string()
    .trim()
    .refine((val) => {
      try {
        const u = new URL(normalizeUrlInput(val));
        return u.hostname.includes(".");
      } catch {
        return false;
      }
    }, "Please enter a valid website URL (e.g., https://yourwebsite.com)."),
  email: z.string().trim().email("Please enter a valid email address."),
  whatsappNumber: z
    .string()
    .trim()
    .min(7, "Please enter a valid WhatsApp number with country code."),
  requiredService: z.enum(SERVICES),
  message: z
    .string()
    .trim()
    .min(10, "Please share a short note about your goals (at least 10 characters)."),
});

type FieldErrors = Partial<Record<keyof z.infer<typeof contactSchema>, string>>;

export function ContactFormClient() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") || "";
  const initialServiceParam = searchParams.get("service") || "";
  const isWhatsappChannel = searchParams.get("channel") === "whatsapp";
  const matchedService =
    SERVICES.find(
      (s) => s.toLowerCase() === initialServiceParam.toLowerCase()
    ) ?? "Website speed optimization";

  const [form, setForm] = React.useState({
    fullName: "",
    businessName: "",
    websiteUrl: initialUrl,
    email: "",
    whatsappNumber: "",
    requiredService: matchedService,
    message: "",
  });

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submittedDemo, setSubmittedDemo] = React.useState(false);

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = contactSchema.safeParse(form);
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
    setSubmittedDemo(true);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <DemoBanner
        theme="light"
        message="Frontend Form Validation Preview (M1): Submitting this form validates your input locally without sending data to a backend. Live Supabase lead capture connects in M6."
      />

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
                <span>Manual review of your speed, SEO, and conversion bottlenecks.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                <span>Clear action roadmap with timeline and transparent scope.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-violet-600 mt-0.5" />
                <span>Zero obligation—keep our recommendations even if you build in-house.</span>
              </li>
            </ul>
          </Card>
        </div>

        <Card className="lg:col-span-7 p-6 sm:p-8">
          {submittedDemo ? (
            <div className="py-10 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Form Validated (Demo Preview Only)
              </h2>
              <p className="mx-auto max-w-md text-sm text-slate-600">
                Thank you, <span className="font-semibold">{form.fullName}</span>.
                Your enquiry details passed client-side validation. Because M1 is
                frontend-only, no data was sent to a server or database.
              </p>
              <Button
                variant="outlineLight"
                onClick={() => setSubmittedDemo(false)}
              >
                Edit Demo Enquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="fullName" className="text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <Input
                    id="fullName"
                    placeholder="Alex Morgan"
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-rose-600">{errors.fullName}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="businessName" className="text-xs font-semibold text-slate-700">
                    Business Name *
                  </label>
                  <Input
                    id="businessName"
                    placeholder="Morgan Studio LLC"
                    value={form.businessName}
                    onChange={(e) => updateField("businessName", e.target.value)}
                  />
                  {errors.businessName && (
                    <p className="text-xs text-rose-600">{errors.businessName}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="websiteUrl" className="text-xs font-semibold text-slate-700">
                    Website URL *
                  </label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    placeholder="https://yourwebsite.com"
                    value={form.websiteUrl}
                    onChange={(e) => updateField("websiteUrl", e.target.value)}
                  />
                  {errors.websiteUrl && (
                    <p className="text-xs text-rose-600">{errors.websiteUrl}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-xs font-semibold text-slate-700">
                    Email Address *
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="alex@company.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                  {errors.email && (
                    <p className="text-xs text-rose-600">{errors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="whatsappNumber" className="text-xs font-semibold text-slate-700">
                    WhatsApp Number *
                  </label>
                  <Input
                    id="whatsappNumber"
                    type="tel"
                    placeholder="+1 555 010 9988"
                    value={form.whatsappNumber}
                    onChange={(e) => updateField("whatsappNumber", e.target.value)}
                  />
                  {errors.whatsappNumber && (
                    <p className="text-xs text-rose-600">{errors.whatsappNumber}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="requiredService" className="text-xs font-semibold text-slate-700">
                    Required Service *
                  </label>
                  <select
                    id="requiredService"
                    value={form.requiredService}
                    onChange={(e) =>
                      updateField(
                        "requiredService",
                        e.target.value as (typeof SERVICES)[number]
                      )
                    }
                    className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    {SERVICES.map((service) => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="message" className="text-xs font-semibold text-slate-700">
                  Project Details / Message *
                </label>
                <Textarea
                  id="message"
                  placeholder="Tell us what issues you'd like to fix or what results you're aiming for..."
                  value={form.message}
                  onChange={(e) => updateField("message", e.target.value)}
                />
                {errors.message && (
                  <p className="text-xs text-rose-600">{errors.message}</p>
                )}
              </div>

              <Button type="submit" variant="primary" size="lg" className="w-full">
                <Send className="h-4 w-4" />
                Request Free Consultation (Demo)
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
