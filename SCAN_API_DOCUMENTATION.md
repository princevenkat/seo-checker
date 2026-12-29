# SiteCheck AI — Scan API Documentation (M3)

## 1. `POST /api/scan`
Executes a live SSRF-safe website audit and persists results to Supabase.
- **Auth**: Public (subject to `site_settings.public_scanner_enabled`, per-IP rate limit, daily scan limit, and concurrency cap).
- **Request Body**: `{ "url": "https://example.com" }`
- **Responses**:
  - `201 Created`: `{ "auditId": "<uuid>", "targetUrl": "...", "finalUrl": "...", "status": "completed" }`
  - `400 Bad Request`: Invalid URL or SSRF-blocked target.
  - `403 Forbidden`: Public scanner disabled by admin.
  - `429 Too Many Requests`: Rate limit or daily scan limit reached.
  - `503 Service Unavailable`: Missing `PAGESPEED_API_KEY` / `GOOGLE_PAGESPEED_API_KEY` or max concurrency reached.

## 2. `GET /api/scan/[id]`
Retrieves a persisted `audit_reports` row and its ordered `audit_issues`.
- **Auth**: Public by unguessable UUID `id`.
- **Responses**: `200 OK` `{ report, issues }`, `400` invalid UUID, `404` not found.

## 3. `GET /api/scan/[id]/issues`
Retrieves `audit_issues` for a scan (`?top=true` returns only the top 5 issues).
- **Auth**: Public by unguessable UUID `id`.

## 4. `GET /api/scan/history`
Retrieves the latest 50 `audit_reports` across all scanned domains.
- **Auth**: **Admin Only** (`401 Unauthorized` if unauthenticated or not an active admin in `admin_users`).
