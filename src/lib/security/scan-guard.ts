import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkSlidingWindowRateLimit } from "@/lib/security/rate-limit";

let activeScans = 0;

export function getMaxConcurrentScans(): number {
  const parsed = Number(process.env.MAX_CONCURRENT_SCANS || 5);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

export function acquireScanSlot(): boolean {
  const max = getMaxConcurrentScans();
  if (activeScans >= max) {
    return false;
  }
  activeScans += 1;
  return true;
}

export function releaseScanSlot(): void {
  if (activeScans > 0) {
    activeScans -= 1;
  }
}

export function hashClientIp(ip: string): string {
  return crypto.createHash("sha256").update(ip).digest("hex");
}

export async function checkScanPermissionsAndLimits(ip: string): Promise<{
  allowed: boolean;
  status?: number;
  error?: string;
  ipHash: string;
}> {
  const ipHash = hashClientIp(ip);

  // Per-IP burst protection (5 scans per 10 minutes per IP)
  const ipRate = checkSlidingWindowRateLimit(`scan:${ipHash}`, 5, 10 * 60 * 1000);
  if (!ipRate.allowed) {
    return {
      allowed: false,
      status: 429,
      error: `Rate limit exceeded. Please wait ${ipRate.retryAfterSeconds}s before scanning again.`,
      ipHash,
    };
  }

  const supabase = createSupabaseAdminClient();
  const { data: settings, error: settingsErr } = await supabase
    .from("site_settings")
    .select("public_scanner_enabled, daily_scan_limit")
    .eq("id", 1)
    .maybeSingle();

  if (settingsErr || !settings) {
    return {
      allowed: false,
      status: 503,
      error: "Platform settings unavailable.",
      ipHash,
    };
  }

  if (!settings.public_scanner_enabled) {
    return {
      allowed: false,
      status: 403,
      error: "Public website scanning is currently paused by the administrator.",
      ipHash,
    };
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const { count } = await supabase
    .from("scan_usage")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startOfDay.toISOString())
    .in("status", ["success", "failed"]);

  if ((count ?? 0) >= settings.daily_scan_limit) {
    return {
      allowed: false,
      status: 429,
      error: "Daily platform scan limit reached. Please try again tomorrow.",
      ipHash,
    };
  }

  return { allowed: true, ipHash };
}
