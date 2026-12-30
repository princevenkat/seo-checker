import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { leadSubmitSchema } from "@/lib/validation/schemas";
import {
  checkSlidingWindowRateLimit,
  getClientIdentifier,
} from "@/lib/security/rate-limit";
import { computeLeadPriority } from "@/lib/leads/priority";
import { sendNewLeadNotification } from "@/lib/leads/notifications";
import type { LeadRow } from "@/types/database";

export async function POST(request: NextRequest) {
  const clientIp = getClientIdentifier(request);
  const rate = checkSlidingWindowRateLimit(
    `leads:${clientIp}`,
    5,
    10 * 60 * 1000
  );

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many consultation requests. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = leadSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const supabase = createSupabaseAdminClient();
    const normalizedEmail = parsed.data.email.toLowerCase();

    // Duplicate submission protection: reject identical email + website within 15 minutes
    const fifteenMinutesAgo = new Date(
      Date.now() - 15 * 60 * 1000
    ).toISOString();
    const { data: existingLead } = await supabase
      .from("leads")
      .select("id")
      .eq("email", normalizedEmail)
      .eq("website_url", parsed.data.websiteUrl)
      .gte("created_at", fifteenMinutesAgo)
      .limit(1)
      .maybeSingle();

    if (existingLead) {
      return NextResponse.json(
        {
          error:
            "We already received a consultation request for this website recently. Our team will contact you shortly.",
        },
        { status: 409 }
      );
    }

    // Verify auditReportId exists if supplied
    let verifiedAuditId: string | null = null;
    if (parsed.data.auditReportId) {
      const { data: auditExists } = await supabase
        .from("audit_reports")
        .select("id")
        .eq("id", parsed.data.auditReportId)
        .maybeSingle();
      if (auditExists) {
        verifiedAuditId = auditExists.id;
      }
    }

    const priority = computeLeadPriority({
      requestedService: parsed.data.requiredService,
      requestedCallback: parsed.data.requestedCallback,
      selectedIssuesCount: parsed.data.selectedIssues.length,
      businessName: parsed.data.businessName,
      email: normalizedEmail,
      whatsappNumber: parsed.data.whatsappNumber,
    });

    const businessName =
      parsed.data.businessName.trim() ||
      new URL(parsed.data.websiteUrl).hostname.replace(/^www\./, "");

    const initialHistory = [
      {
        at: new Date().toISOString(),
        by: "system",
        type: "note",
        note: `Lead submitted via ${parsed.data.leadSource} (${priority.label} priority: ${priority.score}/100).`,
      },
    ];

    const { data: createdLead, error } = await supabase
      .from("leads")
      .insert({
        audit_report_id: verifiedAuditId,
        customer_name: parsed.data.fullName,
        business_name: businessName,
        website_url: parsed.data.websiteUrl,
        email: normalizedEmail,
        whatsapp_number: parsed.data.whatsappNumber,
        requested_service: parsed.data.requiredService,
        message: parsed.data.message,
        lead_status: "New",
        preferred_contact_method: parsed.data.preferredContactMethod,
        requested_callback: parsed.data.requestedCallback,
        selected_issues: parsed.data.selectedIssues,
        lead_source: parsed.data.leadSource,
        priority_score: priority.score,
        priority_label: priority.label,
        priority_reason: priority.reason,
        contact_history: initialHistory,
      })
      .select("*")
      .single<LeadRow>();

    if (error || !createdLead) {
      return NextResponse.json(
        { error: "Unable to save your consultation request right now." },
        { status: 500 }
      );
    }

    // Non-blocking admin email notification
    try {
      const { data: settings } = await supabase
        .from("site_settings")
        .select("company_email")
        .eq("id", 1)
        .maybeSingle();

      await sendNewLeadNotification({
        lead: createdLead,
        recipientEmail: settings?.company_email,
      });
    } catch {
      // Never fail lead submission if email notification fails
    }

    return NextResponse.json(
      {
        ok: true,
        leadId: createdLead.id,
        createdAt: createdLead.created_at,
        priority: {
          score: createdLead.priority_score,
          label: createdLead.priority_label,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Service configuration unavailable. Please try again later." },
      { status: 503 }
    );
  }
}
