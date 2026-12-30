import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { LeadRow } from "@/types/database";

export interface NotificationResult {
  sent: boolean;
  reason?: string;
}

export async function sendNewLeadNotification(params: {
  lead: LeadRow;
  recipientEmail?: string | null;
  fetchFn?: typeof fetch;
}): Promise<NotificationResult> {
  const { lead, recipientEmail, fetchFn = fetch } = params;

  if (lead.notification_sent_at) {
    return { sent: false, reason: "already_notified" };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.LEAD_NOTIFICATION_EMAIL_FROM?.trim() ||
    "SiteCheck AI <onboarding@resend.dev>";
  const toEmail =
    recipientEmail?.trim() || process.env.ADMIN_NOTIFICATION_EMAIL?.trim();

  if (!apiKey || !toEmail) {
    return { sent: false, reason: "email_provider_not_configured" };
  }

  const subject = `[SiteCheck AI] ${lead.priority_label} Priority Lead: ${lead.business_name || lead.customer_name}`;
  const textBody = [
    `New Consultation Lead (${lead.priority_label} Priority — Score ${lead.priority_score}/100)`,
    `Reason: ${lead.priority_reason || "Standard enquiry"}`,
    "",
    `Name: ${lead.customer_name}`,
    `Business: ${lead.business_name || "N/A"}`,
    `Website: ${lead.website_url}`,
    `Email: ${lead.email}`,
    `Phone/WhatsApp: ${lead.whatsapp_number}`,
    `Service: ${lead.requested_service}`,
    `Preferred Contact: ${lead.preferred_contact_method}`,
    `Callback Requested: ${lead.requested_callback ? "Yes" : "No"}`,
    `Lead Source: ${lead.lead_source}`,
    lead.audit_report_id ? `Audit Report ID: ${lead.audit_report_id}` : null,
    "",
    `Message:\n${lead.message}`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  try {
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        text: textBody,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return { sent: false, reason: `provider_http_${res.status}` };
    }

    try {
      const supabase = createSupabaseAdminClient();
      await supabase
        .from("leads")
        .update({ notification_sent_at: new Date().toISOString() })
        .eq("id", lead.id)
        .is("notification_sent_at", null);
    } catch {
      // Non-fatal if timestamp update fails in unit test context
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "provider_network_error" };
  }
}
