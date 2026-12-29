import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("public_scanner_enabled, whatsapp_number, company_email")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { error: "Settings unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json({ settings: data });
  } catch {
    return NextResponse.json(
      { error: "Service configuration unavailable." },
      { status: 503 }
    );
  }
}
