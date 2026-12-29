import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { leadUpdateSchema } from "@/lib/validation/schemas";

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
    const updatePayload: Record<string, unknown> = {
      lead_status: parsed.data.lead_status,
    };
    if (parsed.data.admin_notes !== undefined) {
      updatePayload.admin_notes = parsed.data.admin_notes;
    }

    const { data, error } = await supabase
      .from("leads")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Unable to update lead." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ lead: data });
  } catch {
    return NextResponse.json(
      { error: "Failed to update lead." },
      { status: 500 }
    );
  }
}
