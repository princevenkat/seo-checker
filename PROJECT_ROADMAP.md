# SiteCheck AI — Project Roadmap

Each milestone ends with a mandatory verification gate: TypeScript check (`tsc --noEmit`), lint, unit/integration tests, responsive UI check, security review, and `PROJECT_PROGRESS.md` update.

---

## Milestone 0: Architecture, Documentation & Scaffolding (Current)
- Requirements analysis & system architecture (`SYSTEM_ARCHITECTURE.md`)
- Database schema & RLS design (`DATABASE_SCHEMA.md`)
- Security threat model & SSRF plan (`SECURITY_PLAN.md`)
- Project roadmap (`PROJECT_ROADMAP.md`) & progress tracker (`PROJECT_PROGRESS.md`)
- Environment variable template (`.env.example`)

---

## M1 — Project Setup & Public Landing Page
**Goal**: Initialize Next.js (App Router, TypeScript, Tailwind CSS, shadcn/ui) and build the distinctive dark-navy + purple/violet SaaS landing page.
- Configure `next.config.ts` with security headers, `tsconfig.json`, Tailwind theme tokens, and `src/lib/env.ts`.
- Build landing page sections:
  - Sticky navbar + brand identity
  - Hero section with live Website URL Scanner input (no login required)
  - "How It Works" 3-step visual flow
  - Features & Benefits grid (Performance, SEO, Mobile, Security, UX, AI Insights)
  - Interactive/realistic Sample Audit Report preview (clearly labeled as an illustrative sample)
  - Strong Consultation CTA + Footer
- **Gate**: `npm run build`, `tsc --noEmit`, responsive check (375px mobile & 1440px desktop).

---

## M2 — Supabase Integration & Database
**Goal**: Provision database schema, RLS policies, typed Supabase clients, and health check.
- Write SQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`, `003_seed_settings.sql`).
- Implement `src/lib/supabase/client.ts`, `server.ts`, `admin.ts`.
- Implement `/api/health` verifying database connectivity without exposing secrets.
- **Gate**: Migrations verified, RLS policies tested, zero service-role key exposure in client bundle.

---

## M3 — Website Scanning Engine (SSRF-Safe)
**Goal**: Build the real, evidence-backed scanning engine with strict SSRF protection.
- Implement `src/lib/security/ssrf.ts` & `safe-fetch.ts` (scheme check, DNS lookup, private/reserved IP blocking, manual redirect validation).
- Implement `src/lib/security/rate-limit.ts` (sliding window + concurrency semaphore).
- Implement `src/lib/audit/pagespeed.ts` (Google PageSpeed Insights API v5 client for mobile & desktop).
- Implement `src/lib/audit/html-inspector.ts` (SEO meta, canonical, headings, `robots.txt`, `sitemap.xml`, viewport, alt coverage, UX checks).
- Implement `src/lib/audit/security-inspector.ts` (HTTPS, HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, mixed content).
- Implement `src/lib/audit/scorer.ts` (deterministic category & overall scores + Top 5 issue prioritization).
- Implement `POST /api/scan`.
- **Gate**: Unit tests for SSRF (all private/loopback/metadata ranges + redirects) and deterministic scorer; live scan test against a real public domain.

---

## M4 — Audit Results Dashboard
**Goal**: Build the light-themed, high-clarity `/report/[id]` dashboard.
- Overall health score radial gauge + category score cards (Performance, SEO, Mobile, Security, UX).
- Core Web Vitals & telemetry breakdown (LCP, CLS, FCP, TTFB, HTTPS/header badges).
- **Top 5 Critical Issues** displayed initially with severity badges, plain evidence, and expandable "View All Verified Issues" drawer/section.
- Prominent "Request Professional Help" CTA & WhatsApp quick action.
- **Gate**: Responsive mobile/desktop check, real persisted audit rendering, clean empty/error/loading states.

---

## M5 — Gemini AI Recommendations
**Goal**: Integrate `@google/genai` (`gemini-helium`) securely on the server to enrich verified findings.
- Implement `src/lib/ai/gemini.ts` and `src/lib/ai/schemas.ts` (strict JSON output validated with Zod).
- Prompt engineering: pass *only* verified findings JSON; instruct model to explain in simple language, quantify business impact, prioritize practical fixes, and never invent issues.
- Respect `platform_settings.ai_recommendations_enabled` toggle; log token usage & latency in `ai_usage_logs`.
- Display AI executive summary & per-issue recommendations in `/report/[id]`.
- **Gate**: Verified findings grounding test, graceful fallback when AI is disabled or errors, `ai_usage_logs` persistence verified.

---

## M6 — Lead Generation & Contact Integration
**Goal**: Capture high-intent leads from audit reports and landing page CTAs.
- Build Consultation Request modal/form (Customer name, Business name, Website URL, Email, WhatsApp number, Required service, Message).
- Implement `POST /api/leads` with Zod validation and Supabase persistence.
- Integrate dynamic WhatsApp deep-link (`https://wa.me/...`) using `platform_settings`.
- **Gate**: Form validation tests, lead persisted in Supabase, WhatsApp link verified.

---

## M7 — Admin Dashboard
**Goal**: Build secure admin authentication and management console at `/admin/*`.
- Admin login (`/admin/login`) via Supabase Auth + `middleware.ts` & server-side `is_admin()` verification.
- Overview dashboard: Total scans, Total leads, AI usage statistics (tokens, success rate, latency), scan usage chart.
- Recent Audit Reports table with drill-down links to `/report/[id]`.
- Lead CRM table: filter by status, update status (`new`, `contacted`, `qualified`, `converted`, `archived`), add admin notes.
- Platform Settings page: enable/disable public scanning, configure rate limits & concurrency, enable/disable AI recommendations, configure agency contact email & WhatsApp details.
- **Gate**: Unauthorized access to `/admin/*` and `/api/admin/*` blocked (401/redirect), settings toggles immediately affect `/api/scan` and `/report/[id]`.

---

## M8 — PDF Reports & SaaS Readiness
**Goal**: Branded PDF export and verification of SaaS-ready architecture.
- Implement `GET /api/audits/[id]/pdf` using `@react-pdf/renderer` (overall score, category scores, top issues, AI recommendations, agency CTA).
- Add "Download PDF Report" button on `/report/[id]`.
- Verify SaaS-ready schema hooks (`organizations`, `plans`, `subscriptions`, `previous_audit_id`) are cleanly typed and documented for v2.0.
- **Gate**: Valid downloadable PDF generated from real audit data; zero broken layouts.

---

## M9 — Security Hardening, Testing & Deployment
**Goal**: Final security audit, automated test suite, and Vercel deployment readiness.
- Full SSRF, rate-limit, auth, and validation test suite run.
- Bundle & secret leak audit (`NEXT_PUBLIC_*` vs server-only).
- `vercel.json` / production environment checklist and final `PROJECT_PROGRESS.md` sign-off.
- **Gate**: All tests pass, `npm run build` succeeds cleanly, security checklist 100% checked.
