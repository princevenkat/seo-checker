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
  "In Progress",
  "Converted",
  "Closed",
] as const;

export const leadSubmitSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters.").max(160),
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
  whatsappNumber: z.string().trim().min(7, "Please provide a valid WhatsApp number.").max(40),
  requiredService: z.enum(REQUESTED_SERVICES),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(2000),
  auditReportId: z.string().uuid().optional().nullable(),
});

export const leadUpdateSchema = z.object({
  lead_status: z.enum(LEAD_STATUSES),
  admin_notes: z.string().trim().max(2000).optional().nullable(),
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
