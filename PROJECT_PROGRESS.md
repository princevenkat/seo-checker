# SiteCheck AI — Project Progress Tracker

**Current Phase**: M4 — Gemini AI Recommendations Engine (**Code Complete — Pending `005_m4_ai_columns.sql` & Live Verification**)  
**Next Milestone**: Apply `005_m4_ai_columns.sql` → M8 PDF Reports & M9 Final Hardening

---

## Milestone Status

| Milestone | Description | Status | Verification Gate |
|---|---|---|---|
| **M0** | Architecture, Documentation & Env Scaffolding | **Completed** | Docs & `.env.example` created |
| **M1** | Project Setup & Public Landing Page + 5 Frontend Routes | **Completed** | `typecheck`, `lint`, `next build` passed |
| **M2** | Supabase Integration & Database | **Completed** | Live DB, RLS, Auth, Leads, Settings & `next build` passed |
| **M3** | Website Scanning Engine (SSRF-Safe) | **Completed** | 14 Vitest tests, `typecheck`, `lint`, `next build` passed |
| **M4** | Gemini AI Recommendations Engine | **Code Complete (Pending `005` Migration)** | 21 Vitest tests, `typecheck`, `lint`, `next build` passed |
| **M5–M7** | Report UI, Lead Capture & Admin Console | **Completed** | Integrated in M2–M4 |
| **M8** | PDF Reports & SaaS Readiness | Pending | PDF export, SaaS schema types |
| **M9** | Security Hardening, Testing & Deployment | Pending | Full test suite, bundle audit |

---

## Completed Work (M4)
- **Gemini AI Engine (`@google/genai`, `gemini-helium`)**:
  - [src/lib/ai/schemas.ts](./src/lib/ai/schemas.ts), [src/lib/ai/prompt.ts](./src/lib/ai/prompt.ts), [src/lib/ai/gemini.ts](./src/lib/ai/gemini.ts), [src/lib/ai/service.ts](./src/lib/ai/service.ts).
  - Prompt-injection fencing (`<UNTRUSTED_AUDIT_FINDINGS_JSON>`), strict Zod validation, `related_issue_id` grounding check, token tracking, caching by `(reportId, promptVersion)`, and `429`/timeout handling.
- **SQL Migration**: [005_m4_ai_columns.sql](./supabase/migrations/005_m4_ai_columns.sql).
- **AI API Endpoints**: `POST /api/ai/recommendations`, `GET /api/ai/recommendations/[reportId]`, `POST /api/ai/recommendations/[reportId]/regenerate` (admin-only).
- **Frontend & Admin Integration**:
  - [src/components/report/ai-recommendations-section.tsx](./src/components/report/ai-recommendations-section.tsx) integrated into `/report/[id]` with AI Summary, Priority Recommendation Cards, 3-phase Roadmap, and Professional Services + WhatsApp CTA.
  - [src/components/admin/admin-dashboard-client.tsx](./src/components/admin/admin-dashboard-client.tsx) updated with Gemini model selector, daily AI limit, daily usage, total generated, failed runs, token count, and prompt version.
- **Documentation**: [GEMINI_INTEGRATION.md](./GEMINI_INTEGRATION.md), [AI_PROMPT_DESIGN.md](./AI_PROMPT_DESIGN.md), [AI_RECOMMENDATION_SCHEMA.md](./AI_RECOMMENDATION_SCHEMA.md), [AI_USAGE_AND_COST.md](./AI_USAGE_AND_COST.md), [AI_SECURITY.md](./AI_SECURITY.md).

## Pending Manual Action
- Run [005_m4_ai_columns.sql](./supabase/migrations/005_m4_ai_columns.sql) in **Supabase Dashboard → SQL Editor**, then verify a live scan-to-AI report on `/`.
