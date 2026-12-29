import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { leadSubmitSchema } from "@/lib/validation/schemas";
import {
  checkSlidingWindowRateLimit,
  getClientIdentifier,
} from "@/lib/security/rate-limit";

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
        error: "Too many consultation requests. Please wait a few minutes and try again.",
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

    // Duplicate submission protection: reject identical email + website within 15 minutes
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: existingLead } = await supabase
      .from("leads")
      .select("id")
      .eq("email", parsed.data.email.toLowerCase())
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

    const { data, error } = await supabase
      .from("leads")
      .insert({
        audit_report_id: parsed.data.auditReportId ?? null,
        customer_name: parsed.data.fullName,
        business_name: parsed.data.businessName,
        website_url: parsed.data.websiteUrl,
        email: parsed.data.email.toLowerCase(),
        whatsapp_number: parsed.data.whatsappNumber,
        requested_service: parsed.data.requiredService,
        message: parsed.data.message,
        lead_status: "New",
      })
      .select("id, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Unable to save your consultation request right now." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ok: true, leadId: data.id, createdAt: data.created_at },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Service configuration unavailable. Please try again later." },
      { status: 503 }
    );
  }
}
