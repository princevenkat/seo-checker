# SiteCheck AI — End-to-End QA Report (M7)

Executed against production `next start` build and live Supabase / PageSpeed / Gemini services:

| Test Case | Result | Evidence |
|---|---|---|
| `npm test` (`vitest run`) | **PASS** | 5 test files, 28/28 tests passed |
| `npm run typecheck` & `npm run lint` | **PASS** | 0 errors, 0 warnings |
| `npm run build` | **PASS** | 23 App Router routes compiled |
| `GET /api/health` + Security Headers | **PASS** | `200 OK`, `database: "connected"`, `X-Frame-Options: DENY`, HSTS present |
| Public Routes & `/admin` Redirect | **PASS** | `/`, `/analyzing`, `/report/demo`, `/report/[id]`, `/contact`, `/admin/login` returned `200`; `/admin` unauthenticated returned `307` |
| SSRF Rejection (`POST /api/scan`) | **PASS** | `127.0.0.1`, `169.254.169.254`, `file:///etc/passwd` all returned `400` |
| Admin API Protection (`401`) | **PASS** | `/api/admin/stats`, `/api/admin/leads`, `/api/admin/settings`, `/api/scan/history`, `/api/ai/.../regenerate` returned `401` |
| M6 Lead + Priority + Duplicate `409` | **PASS** | `POST /api/leads` returned `201` (`score=80`, `High`), duplicate returned `409`, test row cleaned up |
| PDF Download (`GET /api/reports/[id]/pdf`) | **PASS** | `0673fd96-51d5-4f36-8c6c-051167462c3d` returned `200` (`application/pdf`), invalid UUID `400`, missing `404` |
| Resend Live Email Delivery | **NOT RUN (No Key)** | `RESEND_API_KEY` not set in `.env.local`; verified via mocked unit test in `tests/leads/leads.test.ts` |
