import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AdminUserRow } from "@/types/database";

export interface AuthenticatedAdmin {
  authUserId: string;
  email: string;
  admin: AdminUserRow;
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const adminClient = createSupabaseAdminClient();
    const { data: adminRow, error: adminError } = await adminClient
      .from("admin_users")
      .select("*")
      .eq("auth_user_id", user.id)
      .eq("is_active", true)
      .maybeSingle<AdminUserRow>();

    if (adminError || !adminRow) {
      return null;
    }

    return {
      authUserId: user.id,
      email: user.email ?? adminRow.email,
      admin: adminRow,
    };
  } catch {
    return null;
  }
}

export async function requireAdminApi(): Promise<
  | { ok: true; context: AuthenticatedAdmin }
  | { ok: false; response: NextResponse }
> {
  const context = await getAuthenticatedAdmin();
  if (!context) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized. Admin authentication required." },
        { status: 401 }
      ),
    };
  }

  return { ok: true, context };
}
