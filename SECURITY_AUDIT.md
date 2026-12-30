# SiteCheck AI — Security Audit (M7)

## Findings & Remediations

| Severity | Finding | Status | Remediation |
|---|---|---|---|
| **Critical** | None open | **Clear** | SSRF, RLS, Admin Auth, and Secret isolation verified |
| **Medium** | Missing `Strict-Transport-Security` header in [next.config.ts](file:///d:/Projects/seo-checker/next.config.ts) | **Fixed** | Added `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` |
| **Low** | Unused `Sparkles` import ESLint warning in `admin-dashboard-client.tsx` | **Fixed** | Removed unused import; `eslint` now passes with 0 warnings |
| **Low** | `RESEND_API_KEY` not configured in `.env.local` | **Accepted / Documented** | Email alerts degrade safely without blocking lead creation; configure in Vercel for live email delivery |

## Verified Controls
- **SSRF**: Scheme/port/hostname/CIDR IPv4+IPv6 blocking + socket IP pinning + manual redirect validation (`tests/security/ssrf.test.ts` + live `POST /api/scan` `400` checks).
- **Supabase RLS & Auth**: RLS enabled on all 8 tables (`is_active_admin()`), `service_role` isolated to server-only code, `/admin` redirects unauthenticated requests (`307`), `/api/admin/*` and `/api/ai/.../regenerate` return `401`.
- **Rate Limiting & Abuse**: IP burst limits on `/api/scan`, `/api/leads`, `/api/ai/recommendations`, `/api/reports/[reportId]/pdf`, plus 15-minute duplicate lead protection (`409`).
