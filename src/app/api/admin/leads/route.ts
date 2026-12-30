import { NextResponse, type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { LEAD_SOURCES, LEAD_STATUSES } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const statusParam = sp.get("status");
  const sourceParam = sp.get("source");
  const searchParam = sp.get("search")?.trim() || "";
  const sortParam = sp.get("sort") || "newest";
  const page = Math.max(1, Number(sp.get("page") || 1) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(sp.get("pageSize") || 15) || 15));

  const validStatus = LEAD_STATUSES.find((s) => s === statusParam);
  const validSource = LEAD_SOURCES.find((s) => s === sourceParam);

  try {
    const supabase = createSupabaseAdminClient();
    let query = supabase.from("leads").select("*", { count: "exact" });

    if (validStatus) {
      query = query.eq("lead_status", validStatus);
    }
    if (validSource) {
      query = query.eq("lead_source", validSource);
    }
    if (searchParam) {
      const safe = searchParam.replace(/[%_(),]/g, "");
      if (safe) {
        query = query.or(
          `customer_name.ilike.%${safe}%,business_name.ilike.%${safe}%,email.ilike.%${safe}%,website_url.ilike.%${safe}%`
        );
      }
    }

    if (sortParam === "priority") {
      query = query
        .order("priority_score", { ascending: false })
        .order("created_at", { ascending: false });
    } else if (sortParam === "oldest") {
      query = query.order("created_at", { ascending: true });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query.range(from, to);

    if (error) {
      return NextResponse.json(
        { error: "Unable to fetch leads." },
        { status: 500 }
      );
    }

    const total = count ?? 0;
    return NextResponse.json({
      leads: data ?? [],
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve leads." },
      { status: 500 }
    );
  }
}
