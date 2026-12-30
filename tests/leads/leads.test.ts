import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { computeLeadPriority } from "@/lib/leads/priority";
import { buildWhatsAppEnquiryUrl } from "@/lib/leads/whatsapp";
import { sendNewLeadNotification } from "@/lib/leads/notifications";
import { leadSubmitSchema, leadUpdateSchema } from "@/lib/validation/schemas";
import type { LeadRow } from "@/types/database";

const BASE_LEAD: LeadRow = {
  id: "55555555-5555-4555-8555-555555555555",
  audit_report_id: "0673fd96-51d5-4f36-8c6c-051167462c3d",
  customer_name: "Alex Morgan",
  business_name: "Morgan Studio",
  website_url: "https://example.com",
  email: "alex@example.com",
  whatsapp_number: "+15550109988",
  requested_service: "Website speed optimization",
  message: "Please help optimize our homepage LCP and security headers.",
  lead_status: "New",
  admin_notes: null,
  preferred_contact_method: "WhatsApp",
  requested_callback: true,
  selected_issues: [
    { id: "i1", title: "Missing H1", severity: "high", category: "seo" },
  ],
  lead_source: "report_page",
  priority_score: 80,
  priority_label: "High",
  priority_reason: "Explicit service • Callback requested",
  next_follow_up_at: null,
  contact_history: [],
  notification_sent_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe("Lead Generation, Priority, WhatsApp & Notifications (M6)", () => {
  const prevResend = process.env.RESEND_API_KEY;

  beforeEach(() => {
    process.env.RESEND_API_KEY = "re_test_key";
  });

  afterEach(() => {
    process.env.RESEND_API_KEY = prevResend;
  });

  it("validates lead submission and update schemas", () => {
    const valid = leadSubmitSchema.safeParse({
      fullName: "Alex Morgan",
      businessName: "Morgan Studio",
      websiteUrl: "example.com",
      email: "alex@example.com",
      whatsappNumber: "+1 555 010 9988",
      requiredService: "SEO optimization",
      message: "Looking to fix our missing canonicals and meta tags.",
      requestedCallback: true,
      preferredContactMethod: "WhatsApp",
      leadSource: "report_page",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.websiteUrl).toBe("https://example.com");
    }

    const upd = leadUpdateSchema.safeParse({
      lead_status: "Proposal Sent",
      contact_note: "Sent quote via email.",
    });
    expect(upd.success).toBe(true);
  });

  it("computes transparent lead priority without sensitive attributes", () => {
    const high = computeLeadPriority({
      requestedService: "Website redesign",
      requestedCallback: true,
      selectedIssuesCount: 3,
      businessName: "Acme Corp",
      email: "owner@acme.com",
      whatsappNumber: "+15550199999",
    });
    expect(high.label).toBe("High");
    expect(high.score).toBe(100);
    expect(high.reason).toContain("Callback requested");

    const low = computeLeadPriority({
      requestedService: "Other",
      requestedCallback: false,
      selectedIssuesCount: 0,
      businessName: "",
      email: "a@b.com",
      whatsappNumber: "1234567",
    });
    expect(low.label).toBe("Low");
    expect(low.score).toBe(20);
  });

  it("builds prefilled WhatsApp links when configured and falls back cleanly when empty", () => {
    const direct = buildWhatsAppEnquiryUrl({
      whatsappNumber: "+1 (555) 010-9988",
      websiteUrl: "https://example.com",
      reportId: "0673fd96-51d5-4f36-8c6c-051167462c3d",
      importantIssues: ["Missing H1", "Missing HSTS"],
      requestedService: "SEO optimization",
    });
    expect(direct.isDirectWhatsApp).toBe(true);
    expect(direct.href).toContain("https://wa.me/15550109988?text=");
    expect(decodeURIComponent(direct.href)).toContain("https://example.com");

    const fallback = buildWhatsAppEnquiryUrl({
      whatsappNumber: "",
      websiteUrl: "https://example.com",
    });
    expect(fallback.isDirectWhatsApp).toBe(false);
    expect(fallback.href).toContain("/contact?channel=whatsapp");
  });

  it("prevents duplicate email notifications and handles provider failures safely", async () => {
    const alreadySent = await sendNewLeadNotification({
      lead: { ...BASE_LEAD, notification_sent_at: new Date().toISOString() },
      recipientEmail: "admin@sitecheck.ai",
    });
    expect(alreadySent.sent).toBe(false);
    expect(alreadySent.reason).toBe("already_notified");

    const failProvider = await sendNewLeadNotification({
      lead: BASE_LEAD,
      recipientEmail: "admin@sitecheck.ai",
      fetchFn: async () => new Response("error", { status: 502 }),
    });
    expect(failProvider.sent).toBe(false);
    expect(failProvider.reason).toBe("provider_http_502");

    const okProvider = await sendNewLeadNotification({
      lead: BASE_LEAD,
      recipientEmail: "admin@sitecheck.ai",
      fetchFn: async () => new Response(JSON.stringify({ id: "em_1" }), { status: 200 }),
    });
    expect(okProvider.sent).toBe(true);
  });
});
