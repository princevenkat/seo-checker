# SiteCheck AI — Security Plan

## 1. Threat Model & Security Objectives
SiteCheck AI accepts arbitrary user-supplied URLs and fetches external web resources on behalf of anonymous visitors, invokes paid third-party APIs (PageSpeed Insights, Gemini), and stores customer PII (leads) and admin configuration in Supabase.

Primary threats addressed:
1. **Server-Side Request Forgery (SSRF)** against cloud metadata endpoints (`169.254.169.254`), localhost, or internal/private networks.
2. **Abuse / Denial of Wallet** via automated scanning bots exhausting PageSpeed Insights and Gemini quotas.
3. **Secret Exposure** of `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, or `GOOGLE_PAGESPEED_API_KEY` in client bundles.
4. **Prompt Injection** via maliciously crafted HTML `<title>` or `<meta>` tags passed to Gemini.
5. **Unauthorized Admin Access & Data Leakage** of customer leads or platform settings.

---

## 2. SSRF Protection Architecture (`src/lib/security/ssrf.ts` & `safe-fetch.ts`)

Every user-supplied URL must pass a multi-stage validation pipeline before any outbound HTTP request is made:

1. **Syntactic & Protocol Validation**:
   - Only `http:` and `https:` schemes are permitted (`file:`, `ftp:`, `gopher:`, `javascript:`, `data:` are rejected).
   - Reject URLs containing embedded credentials (`user:pass@host`).
   - Reject non-standard ports if restricted, or allow only `80` and `443` by default.
   - Reject raw IP literals if policy requires domain names, or validate IP literals through the exact same IP blocklist.

2. **DNS Resolution & IP Blocklist**:
   - Resolve hostname via `dns.lookup(hostname, { all: true })`.
   - Reject if DNS fails or returns zero addresses.
   - Inspect **every** returned IPv4 and IPv6 address and block:
     - **IPv4 Loopback**: `127.0.0.0/8`
     - **IPv4 Private (RFC 1918)**: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
     - **IPv4 Link-Local / Cloud Metadata**: `169.254.0.0/16`
     - **IPv4 CGNAT**: `100.64.0.0/10`
     - **IPv4 Unspecified / Broadcast / Multicast / Reserved**: `0.0.0.0/8`, `224.0.0.0/4`, `240.0.0.0/4`, `255.255.255.255/32`
     - **IPv6 Loopback & Unspecified**: `::1/128`, `::/128`
     - **IPv6 Unique Local (ULA)**: `fc00::/7`
     - **IPv6 Link-Local**: `fe80::/10`
     - **IPv6 Multicast**: `ff00::/8`
     - **IPv4-mapped IPv6**: `::ffff:0:0/96` (extract embedded IPv4 and run IPv4 blocklist)

3. **Safe Redirect Handling**:
   - Disable automatic redirect following (`redirect: 'manual'`).
   - Allow at most `5` redirect hops (`301`, `302`, `303`, `307`, `308`).
   - Resolve relative `Location` headers against the current URL, then re-run the full syntactic + DNS + IP blocklist check on the destination before following.

4. **Response Size & Timeout Caps**:
   - Enforce `AbortSignal.timeout(10000)` per HTTP fetch and `25000ms` overall scan budget.
   - Cap HTML response body read to `2 MB` to prevent memory exhaustion.

---

## 3. Rate Limiting, Concurrency & Cost Controls

- **Public Scan Toggle**: `/api/scan` checks `platform_settings.public_scanning_enabled` before executing.
- **Per-IP Rate Limiting**: Sliding-window counter (backed by Supabase `scan_rate_limits` table or Redis/Upstash if configured) enforcing `rate_limit_max_scans` per `rate_limit_window_minutes` (configurable by admin).
- **Concurrency Limiter**: Server-side semaphore capping simultaneous active scans (`MAX_CONCURRENT_SCANS`, default `5`) to protect serverless memory and external API quotas.
- **Duplicate Scan Cooldown / Cache**: Optional short-window cache (e.g., 5 minutes for identical normalized URL) to prevent rapid-fire identical scans while still serving fresh results on demand.
- **AI Token & Cost Guard**:
  - `ai_recommendations_enabled` toggle in `platform_settings`.
  - Input payload to Gemini is strictly bounded to summarized findings JSON (no raw HTML).
  - Every Gemini call logs `prompt_tokens`, `completion_tokens`, `latency_ms`, and `status` in `ai_usage_logs`.

---

## 4. Prompt Injection & AI Safety

- **No Raw HTML to LLM**: Untrusted website HTML/scripts never enter the Gemini prompt.
- **Strict Grounding**: Only structured, server-verified audit findings (rule IDs, measured numeric values, header presence booleans) are serialized as JSON data in the prompt.
- **System Instruction Isolation**: System prompt explicitly instructs Gemini to analyze only the provided findings array, never invent issues, and return strict JSON validated against a Zod schema before saving or rendering.

---

## 5. Authentication, Authorization & Row Level Security (RLS)

- **Admin Authentication**: Powered by Supabase Auth (`email` + `password`).
- **Admin Role Verification**: A dedicated `admin_users` (or `profiles.role = 'admin'`) table checked server-side on every `/admin/*` page and `/api/admin/*` route.
- **Middleware Guard**: `src/middleware.ts` refreshes the Supabase session and redirects unauthenticated requests to `/admin/*` to `/admin/login`.
- **Supabase RLS**:
  - `leads`: `INSERT` allowed for public API (via service role after Zod validation) or restricted; `SELECT`/`UPDATE`/`DELETE` restricted to authenticated admins only.
  - `platform_settings`: Public read of non-sensitive display fields (WhatsApp/contact, public scan enabled) via server API; `UPDATE` restricted to authenticated admins only.
  - `audits` & `audit_issues`: Public `SELECT` by unguessable UUID `id` (or `share_token`) for report viewing; `INSERT`/`UPDATE` via server-side service role only.
  - `ai_usage_logs` & `scan_rate_limits`: Service-role / admin-only access.

---

## 6. API Key Protection & HTTP Security Headers

- **Server-Only Secrets**: `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_PAGESPEED_API_KEY`, and `GEMINI_API_KEY` are never prefixed with `NEXT_PUBLIC_` and are validated in `src/lib/env.ts` (which throws if imported on the client).
- **Security Headers** (configured in `next.config.ts` / `middleware.ts`):
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (production)
  - `Content-Security-Policy` tuned for Next.js, Supabase, and Google Fonts.

---

## 7. Security Verification Checklist (Executed Every Milestone)

- [ ] `npm run typecheck` and `npm run lint` pass with zero errors.
- [ ] SSRF unit tests verify blocking of `localhost`, `127.0.0.1`, `10.x`, `172.16.x`, `192.168.x`, `169.254.169.254`, `::1`, `fc00::/7`, `fe80::/10`, and malicious 302 redirects.
- [ ] Client bundle inspection confirms zero server secrets in `.next/static`.
- [ ] Unauthenticated requests to `/api/admin/*` return `401 Unauthorized`.
- [ ] Malformed inputs to `/api/scan` and `/api/leads` return `400 Bad Request` with safe error messages (no stack traces).
