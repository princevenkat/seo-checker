import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin";
import { getOrGenerateAiRecommendations } from "@/lib/ai/service";

const uuidSchema = z.string().uuid();

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ reportId: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { reportId } = await context.params;
  if (!uuidSchema.safeParse(reportId).success) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  const result = await getOrGenerateAiRecommendations({
    reportId,
    forceRegenerate: true,
  });

  if (result.status === "disabled" || result.status === "limit_reached" || result.status === "failed") {
    return NextResponse.json(
      { error: result.error || "Unable to regenerate AI recommendations." },
      { status: result.httpStatus ?? 500 }
    );
  }

  return NextResponse.json(result, { status: 200 });
}
