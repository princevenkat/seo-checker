import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { leadUpdateSchema } from "@/lib/validation/schemas";
import type { LeadContactEvent, LeadRow } from "@/types/database";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid lead ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = leadUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid lead update payload." },
      { status: 400 }
    );
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data: existing, error: fetchErr } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .maybeSingle<LeadRow>();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const history: LeadContactEvent[] = Array.isArray(existing.contact_history)
      ? [...existing.contact_history]
      : [];

    if (
      parsed.data.lead_status &&
      parsed.data.lead_status !== existing.lead_status
    ) {
      history.push({
        at: new Date().toISOString(),
        by: auth.context.email,
        type: "status_change",
        note: `Status changed from ${existing.lead_status} to ${parsed.data.lead_status}.`,
      });
    }

    if (parsed.data.contact_note) {
      history.push({
        at: new Date().toISOString(),
        by: auth.context.email,
        type: parsed.data.contact_type ?? "note",
        note: parsed.data.contact_note,
      });
    }

    const updatePayload: Record<string, unknown> = {
      contact_history: history.slice(-50),
    };
    if (parsed.data.lead_status !== undefined) {
      updatePayload.lead_status = parsed.data.lead_status;
    }
    if (parsed.data.admin_notes !== undefined) {
      updatePayload.admin_notes = parsed.data.admin_notes;
    }
    if (parsed.data.next_follow_up_at !== undefined) {
      updatePayload.next_follow_up_at = parsed.data.next_follow_up_at;
    }

    const { data, error } = await supabase
      .from("leads")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single<LeadRow>();

    if (error) {
      return NextResponse.json(
        { error: "Unable to update lead." },
        { status: 500 }
      );
    }

    return NextResponse.json({ lead: data });
  } catch {
    return NextResponse.json(
      { error: "Failed to update lead." },
      { status: 500 }
    );
  }
}
