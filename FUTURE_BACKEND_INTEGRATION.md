# SiteCheck AI — Future Backend Integration Guide (M2–M8)

This document maps each M1 frontend placeholder to its upcoming backend milestone.

| M1 Frontend Component | Current M1 Behavior | Target Milestone & Backend Replacement |
|---|---|---|
| `src/components/landing/url-scanner.tsx` | Validates URL format client-side and routes to `/analyzing?url=...` | **M3**: `POST /api/scan` with SSRF protection, rate limiting, PageSpeed Insights & HTML/Security checks, redirecting to `/report/[id]` |
| `src/components/analyzing/analyzing-client.tsx` | Simulated 3.4s 4-step progress animation | **M3/M5**: Real scan job status polling or streaming progress from `/api/scan` |
| `src/app/report/demo/page.tsx` & `src/lib/demo-data.ts` | Renders `SAMPLE_AUDIT_REPORT` | **M4/M5**: Dynamic `/report/[id]` reading persisted `audits`, `audit_issues`, and Gemini AI recommendations from Supabase |
| "Download Report" button on `/report/demo` | Displays placeholder notice | **M8**: `GET /api/audits/[id]/pdf` streaming a `@react-pdf/renderer` document |
| `src/components/contact/contact-form-client.tsx` | Validates with Zod and shows local demo confirmation | **M6**: `POST /api/leads` persisting to Supabase `leads` + dynamic WhatsApp `wa.me` deep-link |
| `src/components/admin/admin-preview-client.tsx` | Static sample metrics & in-memory React state toggles | **M7**: Supabase Auth (`/admin/login` + `middleware.ts`), `/api/admin/stats`, `/api/admin/leads/[id]`, and `/api/admin/settings` |
