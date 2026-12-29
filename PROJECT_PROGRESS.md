# SiteCheck AI — Project Progress Tracker

**Current Phase**: M2 — Supabase Backend & Database Integration (Code Complete — Pending Live DB Credentials & Migration Execution)  
**Next Milestone**: Live M2 DB Verification → M3 — Website Scanning Engine (SSRF-Safe)

---

## Milestone Status

| Milestone | Description | Status | Verification Gate |
|---|---|---|---|
| **M0** | Architecture, Documentation & Env Scaffolding | **Completed** | Docs & `.env.example` created |
| **M1** | Project Setup & Public Landing Page + 5 Frontend Routes | **Completed** | `typecheck`, `lint`, `next build` passed |
| **M2** | Supabase Integration & Database | **Code Complete (Pending Live DB)** | `typecheck`, `lint`, `next build` passed; live DB/Auth test pending `.env.local` |
| **M3** | Website Scanning Engine (SSRF-Safe) | Pending | SSRF tests, scorer tests, live scan |
| **M4** | Audit Results Dashboard (`/report/[id]`) | Pending | Real report UI, Top-5 issues |
| **M5** | Gemini AI Recommendations | Pending | Grounded JSON, usage logging |
| **M6** | Lead Generation & Contact Integration | **Included in M2** | `/contact` wired to `POST /api/leads` |
| **M7** | Admin Dashboard (`/admin/*`) | **Included in M2** | Auth guard, CRM, settings wired to Supabase |
| **M8** | PDF Reports & SaaS Readiness | Pending | PDF export, SaaS schema types |
| **M9** | Security Hardening, Testing & Deployment | Pending | Full test suite, bundle audit |

---

## Completed Work (M2)
- **Supabase Clients & Typed Env Validation**:
  - [src/lib/env.ts](./src/lib/env.ts), [src/lib/supabase/client.ts](./src/lib/supabase/client.ts), [src/lib/supabase/server.ts](./src/lib/supabase/server.ts), [src/lib/supabase/admin.ts](./src/lib/supabase/admin.ts), and [src/types/database.ts](./src/types/database.ts).
- **SQL Migrations & RLS**:
  - [001_initial_schema.sql](./supabase/migrations/001_initial_schema.sql) (`admin_users`, `websites`, `audit_reports`, `audit_issues`, `ai_recommendations`, `leads`, `scan_usage`, `site_settings`).
  - [002_rls_policies.sql](./supabase/migrations/002_rls_policies.sql) (`is_active_admin()` helper + RLS policies on all 8 tables).
  - [003_seed_settings.sql](./supabase/migrations/003_seed_settings.sql) (idempotent singleton `site_settings` row).
- **Admin Authentication & Middleware**:
  - [src/middleware.ts](./src/middleware.ts), [src/lib/auth/admin.ts](./src/lib/auth/admin.ts), [src/app/admin/login/page.tsx](./src/app/admin/login/page.tsx), [src/app/api/auth/logout/route.ts](./src/app/api/auth/logout/route.ts).
- **Validated Backend API Endpoints**:
  - [src/lib/validation/schemas.ts](./src/lib/validation/schemas.ts), [src/lib/security/rate-limit.ts](./src/lib/security/rate-limit.ts)
  - Public: `GET /api/health`, `POST /api/leads`, `GET /api/settings`
  - Admin-guarded (`401` if unauthenticated/unauthorized): `GET /api/admin/stats`, `GET /api/admin/leads`, `PATCH /api/admin/leads/[id]`, `GET/PATCH /api/admin/settings`, `GET /api/admin/audits`.
- **Connected Frontend Pages**:
  - `/contact` ([contact-form-client.tsx](./src/components/contact/contact-form-client.tsx)) now submits to `POST /api/leads`.
  - `/admin` ([page.tsx](./src/app/admin/page.tsx) & [admin-dashboard-client.tsx](./src/components/admin/admin-dashboard-client.tsx)) protected by server-side `getAuthenticatedAdmin()` and connected to real Supabase stats, leads, settings, and logout.

## Verified Checks (M2)
- `npm run typecheck` (`tsc --noEmit`): **Passed** (0 errors).
- `npm run lint` (`eslint`): **Passed** (0 errors).
- `npm run build` (`next build`): **Passed** — all 16 app routes compiled cleanly.

## Remaining Tasks (Before M3)
1. Add `.env.local` (and Vercel Environment Variables) with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
2. Run migrations `001`, `002`, and `003` in the Supabase SQL Editor.
3. Create an admin user in Supabase Auth and insert their `auth_user_id` into `public.admin_users`.
4. Verify live `GET /api/health`, `POST /api/leads`, `/admin/login`, lead status updates, and `site_settings` persistence.
