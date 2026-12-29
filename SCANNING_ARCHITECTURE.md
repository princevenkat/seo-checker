# SiteCheck AI — Scanning Architecture (M3)

## Overview
The M3 scanning engine executes real, evidence-backed website audits on the server (`POST /api/scan`) using a multi-stage pipeline:

1. **Input & SSRF Pre-Flight** ([src/lib/security/ssrf.ts](file:///d:/Projects/seo-checker/src/lib/security/ssrf.ts))
   - Normalizes and validates HTTP/HTTPS URLs, rejecting non-HTTP schemes, embedded credentials, non-standard ports, and local/internal hostnames.
2. **Permission, Rate & Concurrency Guard** ([src/lib/security/scan-guard.ts](file:///d:/Projects/seo-checker/src/lib/security/scan-guard.ts))
   - Checks `site_settings.public_scanner_enabled` and `daily_scan_limit`, enforces per-IP burst limits (5 scans / 10 min), and caps active concurrent scans (`MAX_CONCURRENT_SCANS`, default `5`).
3. **SSRF-Safe HTML & Header Fetch** ([src/lib/security/safe-fetch.ts](file:///d:/Projects/seo-checker/src/lib/security/safe-fetch.ts))
   - Resolves DNS, validates every returned IP against private/loopback/link-local/metadata ranges, pins the socket to the validated IP (preventing DNS rebinding), caps response size at 2 MB, and revalidates up to 5 redirect hops.
4. **Parallel Audit Execution** ([src/lib/audit/orchestrator.ts](file:///d:/Projects/seo-checker/src/lib/audit/orchestrator.ts))
   - **PageSpeed Insights v5** ([pagespeed.ts](file:///d:/Projects/seo-checker/src/lib/audit/pagespeed.ts)): Mobile & desktop Lighthouse category scores, lab metrics (LCP, FCP, CLS, TBT, Speed Index, TTFB), and optimization opportunities.
   - **HTML SEO / Mobile / UX Inspector** ([html-inspector.ts](file:///d:/Projects/seo-checker/src/lib/audit/html-inspector.ts)): Cheerio DOM checks, `robots.txt`, `sitemap.xml`, and up to 5 same-origin internal link checks.
   - **Non-Invasive Security Inspector** ([security-inspector.ts](file:///d:/Projects/seo-checker/src/lib/audit/security-inspector.ts)): HTTPS, HTTP→HTTPS redirect, HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and mixed-content references.
5. **Scoring, Ranking & Persistence** ([scorer.ts](file:///d:/Projects/seo-checker/src/lib/audit/scorer.ts))
   - Computes transparent category & overall scores (`null` if insufficient evidence), ranks top 5 issues, and persists `websites`, `audit_reports`, `audit_issues`, and `scan_usage` in Supabase.
