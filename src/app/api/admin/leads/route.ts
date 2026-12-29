import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { LEAD_STATUSES } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const statusParam = request.nextUrl.searchParams.get("status");
  const validStatus = LEAD_STATUSES.find((s) => s === statusParam);

  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (validStatus) {
      query = query.eq("lead_status", validStatus);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json(
        { error: "Unable to fetch leads." },
        { status: 500 }
      );
    }

    return NextResponse.json({ leads: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve leads." },
      { status: 500 }
    );
  }
}
