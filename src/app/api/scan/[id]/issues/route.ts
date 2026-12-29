import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const uuidSchema = z.string().uuid();

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid audit ID." }, { status: 400 });
  }

  const topOnly = request.nextUrl.searchParams.get("top") === "true";

  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from("audit_issues")
      .select("*")
      .eq("audit_report_id", id)
      .order("priority_rank", { ascending: true });

    if (topOnly) {
      query = query.eq("is_top_issue", true);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Unable to load audit issues." },
        { status: 500 }
      );
    }

    return NextResponse.json({ issues: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve audit issues." },
      { status: 500 }
    );
  }
}
