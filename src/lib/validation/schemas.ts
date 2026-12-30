import { z } from "zod";
import { normalizeUrlInput } from "@/lib/utils";

export const REQUESTED_SERVICES = [
  "Website redesign",
  "Website development",
  "SEO optimization",
  "Website speed optimization",
  "Mobile responsiveness",
  "Website maintenance",
  "Other",
] as const;

export const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal Sent",
  "Won",
  "Lost",
] as const;

export const PREFERRED_CONTACT_METHODS = [
  "Any",
  "WhatsApp",
  "Email",
  "Phone Call",
] as const;

export const LEAD_SOURCES = [
  "contact_page",
  "report_page",
  "ai_recommendation",
  "pdf_report",
  "homepage",
] as const;

export const selectedLeadIssueSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  severity: z.string().trim().min(1).max(40),
  category: z.string().trim().min(1).max(40),
});

export const leadSubmitSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  businessName: z.string().trim().max(160).optional().default(""),
  websiteUrl: z
    .string()
    .trim()
    .max(500)
    .transform((v) => normalizeUrlInput(v))
    .refine((val) => {
      try {
        const u = new URL(val);
        return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".");
      } catch {
        return false;
      }
    }, "Please provide a valid website URL."),
  email: z.string().trim().email("Please provide a valid email address.").max(200),
  whatsappNumber: z.string().trim().min(7, "Please provide a valid phone or WhatsApp number.").max(40),
  requiredService: z.enum(REQUESTED_SERVICES),
  message: z.string().trim().min(10, "Please share at least 10 characters about your project.").max(2000),
  auditReportId: z.string().uuid().optional().nullable(),
  preferredContactMethod: z.enum(PREFERRED_CONTACT_METHODS).optional().default("Any"),
  requestedCallback: z.boolean().optional().default(false),
  selectedIssues: z.array(selectedLeadIssueSchema).max(10).optional().default([]),
  leadSource: z.enum(LEAD_SOURCES).optional().default("contact_page"),
});

export const leadUpdateSchema = z.object({
  lead_status: z.enum(LEAD_STATUSES).optional(),
  admin_notes: z.string().trim().max(2000).optional().nullable(),
  next_follow_up_at: z.string().datetime({ offset: true }).optional().nullable(),
  contact_note: z.string().trim().max(500).optional(),
  contact_type: z.enum(["status_change", "note", "call", "email", "whatsapp"]).optional(),
});

export const ALLOWED_GEMINI_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
] as const;

export const siteSettingsUpdateSchema = z.object({
  public_scanner_enabled: z.boolean(),
  ai_recommendations_enabled: z.boolean(),
  daily_scan_limit: z.number().int().min(1).max(100000),
  whatsapp_number: z.string().trim().max(40),
  company_email: z.string().trim().email("Company email must be valid.").max(200),
  gemini_model: z.enum(ALLOWED_GEMINI_MODELS).optional(),
  daily_ai_limit: z.number().int().min(1).max(50000).optional(),
});
