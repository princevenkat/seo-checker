# SiteCheck AI — M2 Supabase Integration & Backend Preparation Plan

> **Status**: Ready for Review (No database modifications or M2 code deployed yet)

---

## 1. Required Database Tables

All tables live in the `public` schema with `UUID` primary keys (`gen_random_uuid()`), strict `CHECK` constraints, and `TIMESTAMPTZ` audit timestamps (full SQL definitions in [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)):

1. **`organizations`** *(SaaS-ready v2.0 hook)* — `id`, `name`, `slug` (unique), `created_at`, `updated_at`.
2. **`profiles`** — `id` (PK & FK → `auth.users.id`), `organization_id` (nullable FK), `full_name`, `email`, `role` (`'admin' | 'owner' | 'member'`), `created_at`, `updated_at`.
3. **`plans`** & **`subscriptions`** *(SaaS-ready v2.0 hooks, inactive in v1.0)* — plan definitions and org subscription state.
4. **`audits`** — `id`, `organization_id` (nullable), `user_id` (nullable), `previous_audit_id` (self-FK for historical comparisons), `target_url`, `normalized_domain`, `final_url`, `http_status`, `status` (`pending | running | completed | failed`), `error_message`, 6 score columns (`overall_score`, `performance_score`, `seo_score`, `mobile_score`, `security_score`, `ux_score`), `telemetry` (`JSONB`), `ai_status` (`pending | completed | skipped | failed`), `ai_summary` (`JSONB`), `scan_duration_ms`, `requester_ip_hash`, `created_at`, `completed_at`.
5. **`audit_issues`** — `id`, `audit_id` (FK → `audits.id` ON DELETE CASCADE), `rule_id`, `category` (`performance | seo | mobile | security | ux`), `severity` (`critical | high | medium | low`), `title`, `technical_summary`, `evidence` (`JSONB`), `ai_explanation`, `ai_business_impact`, `ai_recommendation`, `ai_service_tag`, `priority_rank`, `is_top_issue` (`BOOLEAN`), `created_at`.
6. **`leads`** — `id`, `audit_id` (nullable FK → `audits.id`), `organization_id` (nullable), `customer_name`, `business_name`, `website_url`, `email`, `whatsapp_number`, `required_service`, `message`, `status` (`new | contacted | qualified | converted | archived`), `admin_notes`, `created_at`, `updated_at`.
7. **`platform_settings`** — Singleton row (`id = 1 CHECK (id = 1)`): `public_scanning_enabled`, `ai_recommendations_enabled`, `rate_limit_max_scans`, `rate_limit_window_minutes`, `max_concurrent_scans`, `agency_name`, `contact_email`, `whatsapp_number`, `whatsapp_default_message`, `updated_by`, `updated_at`.
8. **`ai_usage_logs`** — `id`, `audit_id` (nullable FK), `model`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `latency_ms`, `status`, `error_message`, `created_at`.
9. **`scan_rate_limits`** — `id`, `ip_hash`, `created_at` (indexed on `(ip_hash, created_at DESC)`).

---

## 2. Database Relationships

- `auth.users (1) ── (1) profiles` (`profiles.id` references `auth.users(id) ON DELETE CASCADE`)
- `organizations (1) ── (N) profiles`
- `organizations (1) ── (N) subscriptions ── (1) plans`
- `audits (1) ── (N) audit_issues` (`ON DELETE CASCADE`)
- `audits (1) ── (0..N) leads` (`ON DELETE SET NULL`)
- `audits (1) ── (0..N) ai_usage_logs` (`ON DELETE SET NULL`)
- `audits (1) ── (0..1) audits` (`previous_audit_id` self-reference for future historical comparisons)

---

## 3. Supabase Authentication Architecture

- **Public Visitors**: No login required for landing page scanning (`/`), viewing a report by UUID (`/report/[id]`), or submitting a consultation request (`/contact`).
- **Admin Users**:
  - Authenticated via **Supabase Auth** (`email` + `password`) at `/admin/login` using `@supabase/ssr` cookie-based sessions.
  - **Session Refresh & Route Protection**: `src/middleware.ts` refreshes the Supabase Auth session on every request and redirects unauthenticated requests to `/admin` (except `/admin/login`) to `/admin/login`.
  - **Role Verification**: Every `/admin/*` Server Component and `/api/admin/*` Route Handler verifies both `supabase.auth.getUser()` **and** `profiles.role === 'admin'` server-side before returning any data or performing mutations.
- **Three Typed Supabase Clients**:
  - `src/lib/supabase/client.ts` — Browser client (`NEXT_PUBLIC_SUPABASE_ANON_KEY` only).
  - `src/lib/supabase/server.ts` — Server Component / Route Handler client using `@supabase/ssr` cookies.
  - `src/lib/supabase/admin.ts` — Server-only privileged client (`SUPABASE_SERVICE_ROLE_KEY`, guarded against client imports).

---

## 4. Row Level Security (RLS) Policies

RLS will be enabled on **all** `public.*` tables, backed by a `SECURITY DEFINER` helper `public.is_admin()` checking `profiles.role = 'admin'` for `auth.uid()`.

| Table | Anon / Public | Authenticated Non-Admin | Authenticated Admin | Service Role (Server API) |
|---|---|---|---|---|
| `profiles` | Denied | `SELECT` own row (`id = auth.uid()`) | `SELECT` all rows | Full access |
| `audits` | Denied (`SELECT` via server API by UUID only) | Own org/user rows (`v2.0`) | `SELECT` all rows | Full access |
| `audit_issues` | Denied (`SELECT` via server API by `audit_id` only) | Own org/user rows (`v2.0`) | `SELECT` all rows | Full access |
| `leads` | Denied (writes go through `POST /api/leads`) | Denied | `SELECT`, `UPDATE` | Full access |
| `platform_settings` | Denied (public display fields served via server API) | Denied | `SELECT`, `UPDATE` | Full access |
| `ai_usage_logs` | Denied | Denied | `SELECT` | Full access |
| `scan_rate_limits` | Denied | Denied | `SELECT` | Full access |
| `organizations`, `plans`, `subscriptions` | Denied | Own org `SELECT` (`v2.0`) | `SELECT`, `UPDATE` | Full access |

---

## 5. API Endpoint Requirements (M2 Scope & Beyond)

### M2 Core Endpoints
- **`GET /api/health`**
  - Verifies Next.js server liveness and Supabase PostgreSQL connectivity (`SELECT id FROM platform_settings LIMIT 1`).
  - Returns `{ status: "ok", database: "connected", timestamp }` (200) or safe `{ status: "degraded", database: "error" }` (503) with **zero** secret or stack-trace exposure.

### Planned M3–M8 Endpoints (Schema-Aligned in M2)
- `POST /api/scan` (M3) — SSRF-safe scan orchestrator writing `audits`, `audit_issues`, and `scan_rate_limits`.
- `GET /api/audits/[id]` (M4) — Fetch single audit + top 5 / all issues by UUID.
- `GET /api/audits/[id]/pdf` (M8) — Stream branded PDF report.
- `POST /api/leads` (M6) — Zod-validated lead creation in `leads` + WhatsApp deep-link.
- `GET /api/admin/stats` (M7), `PATCH /api/admin/leads/[id]` (M7), `GET|PATCH /api/admin/settings` (M7) — Admin-guarded endpoints.

---

## 6. Environment Variables

Defined in [.env.example](./.env.example) and validated server-side via Zod in `src/lib/env.ts` (to be created in M2):

| Variable | Scope | Required in M2 | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Public | Yes | Canonical app URL |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Yes | Privileged server-side DB access |
| `GOOGLE_PAGESPEED_API_KEY` | **Server-Only** | M3 | PageSpeed Insights API v5 |
| `GEMINI_API_KEY` | **Server-Only** | M5 | `@google/genai` (`gemini-helium`) |

---

## 7. Security Requirements for M2

1. **Zero Client Secret Exposure**: `SUPABASE_SERVICE_ROLE_KEY` must never be prefixed with `NEXT_PUBLIC_` and `src/lib/supabase/admin.ts` must never be imported in Client Components.
2. **RLS Default-Deny**: Every table has RLS enabled with no permissive `USING (true)` policies for `anon`.
3. **Safe Error Handling**: `/api/health` and all future routes return generic error messages to callers and log details server-side only.
4. **Admin Bootstrap**: Initial admin user is promoted explicitly via SQL (`UPDATE public.profiles SET role = 'admin' WHERE email = ...`) rather than via any public signup endpoint.
5. **No Breaking Changes**: M1 public routes (`/`, `/analyzing`, `/report/demo`, `/contact`, `/admin` preview) remain intact until their respective backend milestones replace them cleanly.
