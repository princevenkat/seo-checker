# SiteCheck AI — Live Smoke Test Report (M8)

## Pre-Push Local Production Build (`next start`) Smoke Results
All checks below were executed against the compiled production build (`next start`) connected to the live Supabase, PageSpeed Insights, and Gemini APIs:
- `GET /api/health` + Security Headers (HSTS, `X-Frame-Options: DENY`): **PASS**
- Public pages (`/`, `/analyzing`, `/report/demo`, `/report/[id]`, `/contact`, `/admin/login`) & `/admin` redirect (`307`): **PASS**
- SSRF Blocking (`127.0.0.1`, `169.254.169.254`, `file:///etc/passwd`): **PASS** (`400`)
- Admin API Auth (`401`): **PASS**
- Live Scan (`https://example.com`) + Gemini AI + Caching + PDF Download (`0673fd96-51d5-4f36-8c6c-051167462c3d`): **PASS**
- M6 Lead Creation (`201`, priority `80`) + Duplicate `409` + Cleanup: **PASS**

## Deployed Vercel Production URL Smoke Tests
- **Status**: **Pending** — awaiting the live Vercel production URL after `origin/main` deployment completes.
