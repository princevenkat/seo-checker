import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getClientIdentifier } from "@/lib/security/rate-limit";
import {
  acquireScanSlot,
  checkScanPermissionsAndLimits,
  releaseScanSlot,
} from "@/lib/security/scan-guard";
import { normalizeAndValidateUrl, SsrfError } from "@/lib/security/ssrf";
import { PageSpeedConfigError } from "@/lib/audit/pagespeed";
import { runWebsiteScan } from "@/lib/audit/orchestrator";

export const maxDuration = 60;

const scanRequestSchema = z.object({
  url: z.string().trim().min(3, "Please enter a website URL.").max(2048),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid URL input." },
      { status: 400 }
    );
  }

  // Syntactic + SSRF pre-validation before acquiring slot or hitting DB
  try {
    normalizeAndValidateUrl(parsed.data.url);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof SsrfError
            ? err.message
            : "Please enter a valid public HTTP/HTTPS URL.",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIdentifier(request);
  const perm = await checkScanPermissionsAndLimits(clientIp);
  if (!perm.allowed) {
    return NextResponse.json(
      { error: perm.error || "Scanning is unavailable." },
      { status: perm.status ?? 429 }
    );
  }

  if (!acquireScanSlot()) {
    return NextResponse.json(
      {
        error:
          "Scanner is currently at maximum concurrency. Please try again in a few seconds.",
      },
      { status: 503 }
    );
  }

  try {
    const result = await runWebsiteScan({
      rawUrl: parsed.data.url,
      ipHash: perm.ipHash,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof SsrfError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof PageSpeedConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to complete website scan.",
      },
      { status: 502 }
    );
  } finally {
    releaseScanSlot();
  }
}
