import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStoredAiRecommendations } from "@/lib/ai/service";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await context.params;
  if (!uuidSchema.safeParse(reportId).success) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  try {
    const data = await getStoredAiRecommendations(reportId);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Unable to load AI recommendations." },
      { status: 500 }
    );
  }
}
