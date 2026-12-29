import * as cheerio from "cheerio";
import { safeFetch } from "@/lib/security/safe-fetch";
import type { SecurityAuditResult, VerifiedIssue } from "@/lib/audit/types";

export async function runSecurityAudit(params: {
  finalUrl: string;
  headers: Record<string, string>;
  htmlBody: string;
  checkHttpRedirect?: boolean;
}): Promise<SecurityAuditResult> {
  const { finalUrl, headers, htmlBody, checkHttpRedirect = true } = params;
  const parsedUrl = new URL(finalUrl);
  const httpsEnabled = parsedUrl.protocol === "https:";

  let httpRedirectsToHttps: boolean | null = null;
  if (httpsEnabled && checkHttpRedirect) {
    try {
      const httpUrl = `http://${parsedUrl.hostname}${parsedUrl.pathname}`;
      const res = await safeFetch(httpUrl, {
        method: "HEAD",
        timeoutMs: 2500,
        maxRedirects: 3,
      });
      httpRedirectsToHttps = res.finalUrl.startsWith("https://");
    } catch {
      httpRedirectsToHttps = null;
    }
  }

  const hasHsts = Boolean(headers["strict-transport-security"]);
  const hasCsp = Boolean(headers["content-security-policy"]);
  const hasXContentType =
    (headers["x-content-type-options"] || "").toLowerCase() === "nosniff";
  const hasReferrerPolicy = Boolean(headers["referrer-policy"]);
  const hasPermissionsPolicy = Boolean(headers["permissions-policy"]);

  // Scan HTML for insecure http:// external resource references when served over HTTPS
  const mixedContentUrls: string[] = [];
  if (httpsEnabled && htmlBody) {
    const $ = cheerio.load(htmlBody);
    const attrs: [string, string][] = [
      ["script[src]", "src"],
      ["link[href]", "href"],
      ["img[src]", "src"],
      ["iframe[src]", "src"],
    ];
    for (const [selector, attr] of attrs) {
      $(selector).each((_, el) => {
        const val = $(el).attr(attr)?.trim();
        if (val && val.toLowerCase().startsWith("http://")) {
          if (mixedContentUrls.length < 10) mixedContentUrls.push(val);
        }
      });
    }
  }

  const issues: VerifiedIssue[] = [];
  let score = 100;

  if (!httpsEnabled) {
    score -= 40;
    issues.push({
      ruleId: "sec-no-https",
      category: "security",
      severity: "critical",
      title: "Website Is Not Served Over HTTPS",
      description:
        "The final resolved URL uses unencrypted HTTP instead of HTTPS.",
      recommendedFix:
        "Enable a valid TLS/SSL certificate and enforce HTTPS across all routes.",
      source: "security_headers",
      evidence: { finalUrl, protocol: parsedUrl.protocol },
    });
  }

  if (httpRedirectsToHttps === false) {
    score -= 10;
    issues.push({
      ruleId: "sec-http-no-redirect",
      category: "security",
      severity: "high",
      title: "HTTP Requests Do Not Redirect to HTTPS",
      description:
        "Requests made over plain http:// did not redirect to https://.",
      recommendedFix:
        "Configure a permanent 301 redirect from HTTP (port 80) to HTTPS (port 443).",
      source: "security_headers",
      evidence: { httpRedirectsToHttps: false },
    });
  }

  if (httpsEnabled && !hasHsts) {
    score -= 12;
    issues.push({
      ruleId: "sec-missing-hsts",
      category: "security",
      severity: "medium",
      title: "Missing Strict-Transport-Security (HSTS) Header",
      description:
        "Hardening recommendation: the Strict-Transport-Security header was not present in the response.",
      recommendedFix:
        "Add `Strict-Transport-Security: max-age=31536000; includeSubDomains` at your CDN or server.",
      source: "security_headers",
      evidence: { header: "strict-transport-security", present: false },
    });
  }

  if (!hasCsp) {
    score -= 15;
    issues.push({
      ruleId: "sec-missing-csp",
      category: "security",
      severity: "medium",
      title: "Missing Content-Security-Policy (CSP) Header",
      description:
        "Hardening recommendation: no Content-Security-Policy header was detected.",
      recommendedFix:
        "Define a Content-Security-Policy restricting trusted script, style, and frame sources.",
      source: "security_headers",
      evidence: { header: "content-security-policy", present: false },
    });
  }

  if (!hasXContentType) {
    score -= 8;
    issues.push({
      ruleId: "sec-missing-x-content-type",
      category: "security",
      severity: "low",
      title: "Missing X-Content-Type-Options: nosniff Header",
      description:
        "Hardening recommendation: X-Content-Type-Options is not set to `nosniff`.",
      recommendedFix: "Add `X-Content-Type-Options: nosniff` to server responses.",
      source: "security_headers",
      evidence: {
        header: "x-content-type-options",
        value: headers["x-content-type-options"] ?? null,
      },
    });
  }

  if (!hasReferrerPolicy) {
    score -= 5;
    issues.push({
      ruleId: "sec-missing-referrer-policy",
      category: "security",
      severity: "low",
      title: "Missing Referrer-Policy Header",
      description:
        "Hardening recommendation: Referrer-Policy header was not present.",
      recommendedFix:
        "Add `Referrer-Policy: strict-origin-when-cross-origin`.",
      source: "security_headers",
      evidence: { header: "referrer-policy", present: false },
    });
  }

  if (!hasPermissionsPolicy) {
    score -= 5;
    issues.push({
      ruleId: "sec-missing-permissions-policy",
      category: "security",
      severity: "low",
      title: "Missing Permissions-Policy Header",
      description:
        "Hardening recommendation: Permissions-Policy header was not present.",
      recommendedFix:
        "Add a `Permissions-Policy` header disabling unused browser features (camera, microphone, geolocation).",
      source: "security_headers",
      evidence: { header: "permissions-policy", present: false },
    });
  }

  if (mixedContentUrls.length > 0) {
    score -= 15;
    issues.push({
      ruleId: "sec-mixed-content",
      category: "security",
      severity: "high",
      title: `Insecure HTTP Resource References Detected (${mixedContentUrls.length})`,
      description:
        "The HTTPS page references external scripts, stylesheets, images, or frames over plain http://.",
      recommendedFix:
        "Update all external resource URLs to use HTTPS.",
      source: "security_headers",
      evidence: { mixedContentUrls },
    });
  }

  return {
    available: true,
    score: Math.max(0, Math.min(100, score)),
    httpsEnabled,
    httpRedirectsToHttps,
    headers: {
      hsts: hasHsts,
      csp: hasCsp,
      xContentTypeOptions: hasXContentType,
      referrerPolicy: hasReferrerPolicy,
      permissionsPolicy: hasPermissionsPolicy,
    },
    mixedContentUrls,
    issues,
  };
}
