import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  checkSlidingWindowRateLimit,
  getClientIdentifier,
} from "@/lib/security/rate-limit";
import { getOrGenerateAiRecommendations } from "@/lib/ai/service";

export const maxDuration = 60;

const requestSchema = z.object({
  reportId: z.string().uuid("Invalid reportId UUID."),
});

export async function POST(request: NextRequest) {
  const clientIp = getClientIdentifier(request);
  const rate = checkSlidingWindowRateLimit(`ai:${clientIp}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  const result = await getOrGenerateAiRecommendations({
    reportId: parsed.data.reportId,
    forceRegenerate: false,
  });

  if (result.status === "disabled" || result.status === "limit_reached" || result.status === "failed") {
    return NextResponse.json(
      { error: result.error || "Unable to generate AI recommendations.", status: result.status },
      { status: result.httpStatus ?? 500 }
    );
  }

  return NextResponse.json(result, { status: 200 });
}
