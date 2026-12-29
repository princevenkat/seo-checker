# SiteCheck AI — System Architecture

## 1. Product Overview & Requirements Analysis

**SiteCheck AI** is an AI-powered website auditing and lead-generation SaaS platform built for a web design and development agency. Public visitors enter a website URL without logging in and receive a real, evidence-backed health report covering **Performance**, **SEO**, **Mobile Experience**, **Security**, and **User Experience (UX)**, along with **Gemini AI-powered recommendations** and a frictionless path to request professional help.

### Core Non-Negotiable Principles
1. **Zero Fabricated Findings**: Every score, metric, and issue must come from real HTTP/HTML/header/TLS inspection, Google PageSpeed Insights (PSI) API, or Lighthouse. No mock data or invented issues in production.
2. **Grounded AI**: Gemini API receives *only* structured, verified audit findings and outputs plain-language explanations, business impact, prioritized fixes, and service recommendations. It must never hallucinate unverified problems.
3. **Defense-in-Depth Security**: Strict SSRF protection (DNS resolution + private/reserved IP blocking + safe redirect handling), server-side-only secrets, rate limiting, scan concurrency caps, Zod validation, and Supabase Row Level Security (RLS).
4. **SaaS-Ready Foundation (v1.0)**: Multi-tenant-ready schema (`organizations`, `profiles`, `subscriptions`, `audit_history` hooks) without exposing paid checkout flows in v1.0.

---

## 2. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Framework** | Next.js (App Router, TypeScript) | Full-stack SSR, RSC, API Route Handlers, Server Actions |
| **Styling & UI** | Tailwind CSS + shadcn/ui | Dark navy + purple/violet SaaS landing; light-themed audit dashboard |
| **Database & Auth** | Supabase (PostgreSQL + Auth + RLS) | Persistent audits, leads, platform settings, admin authentication |
| **Auditing Engine** | Google PageSpeed Insights API + Custom HTTP/HTML/TLS Inspector (+ optional headless Lighthouse runner) | Real performance, SEO, mobile, security, and UX telemetry |
| **AI Engine** | Google Gemini API (`@google/genai`, `gemini-helium`) | Structured, grounded explanations & prioritized recommendations |
| **PDF Generation** | `@react-pdf/renderer` (or server-side PDF generator) | Downloadable branded audit report PDFs |
| **Validation** | `zod` | Strict server & client input/output schema validation |
| **Deployment** | Vercel | Serverless hosting, Edge/Node runtimes, environment secrets |

---

## 3. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENT (Browser)                           │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌───────────────┐  │
│  │  Public Landing Page │  │  Audit Report View   │  │ Admin Console │  │
│  │  (Dark Navy / Violet)│  │  (Light Dashboard)   │  │ (Auth Guarded)│  │
│  └──────────┬───────────┘  └──────────┬───────────┘  └───────┬───────┘  │
└─────────────┼─────────────────────────┼──────────────────────┼──────────┘
              │ POST /api/scan          │ GET /api/audits/:id  │ /api/admin/*
              │                         │ POST /api/leads      │
              ▼                         ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    NEXT.JS SERVER (App Router / Vercel)                 │
│                                                                         │
│  ┌──────────────────┐   ┌────────────────────┐   ┌───────────────────┐  │
│  │ Rate Limiter &   │   │ SSRF-Safe URL      │   │ Supabase Admin    │  │
│  │ Platform Guard   ├──►│ Validator & Fetcher│   │ Auth Middleware   │  │
│  └──────────────────┘   └─────────┬──────────┘   └─────────┬─────────┘  │
│                                   │                        │            │
│                         ┌─────────▼──────────┐             │            │
│                         │  Audit Orchestrator │             │            │
│                         │  - PSI API Client   │             │            │
│                         │  - HTML/Meta/UX     │             │            │
│                         │  - Security Headers │             │            │
│                         │  - Score Aggregator │             │            │
│                         └─────────┬──────────┘             │            │
│                                   │ Verified Findings      │            │
│                         ┌─────────▼──────────┐             │            │
│                         │  Gemini AI Service │             │            │
│                         │  (@google/genai)   │             │            │
│                         └─────────┬──────────┘             │            │
└───────────────────────────────────┼────────────────────────┼────────────┘
                                    │                        │
            ┌───────────────────────┼───────────────┐        │
            ▼                       ▼               ▼        ▼
┌───────────────────┐   ┌───────────────────┐   ┌─────────────────────────┐
│ Google PageSpeed  │   │   Gemini API      │   │  Supabase PostgreSQL    │
│ Insights API (v5) │   │ (gemini-helium)   │   │  + Auth + RLS           │
└───────────────────┘   └───────────────────┘   └─────────────────────────┘
```

---

## 4. Core Request & Data Flows

### 4.1 Public Website Scan Flow (`POST /api/scan`)
1. **Input Validation**: Parse and validate `{ url }` with Zod (`http:` / `https:` only, max length, valid hostname).
2. **Platform & Rate Limit Checks**:
   - Query `platform_settings` to verify `public_scanning_enabled === true`.
   - Enforce per-IP sliding-window rate limit and global active-scan concurrency limit.
3. **SSRF & Reachability Pre-Flight**:
   - Resolve DNS (`A` / `AAAA`) and reject any loopback, private (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local (`169.254.0.0/16`), CGNAT, or IPv6 ULA/link-local addresses.
   - Follow redirects manually (max 5 hops), re-validating every redirect target IP before fetching.
4. **Parallel Audit Execution** (with strict per-check timeouts):
   - **PageSpeed Insights API** (mobile + desktop strategy): Core Web Vitals (LCP, INP/FID, CLS, FCP, TTFB), Lighthouse category scores (Performance, SEO, Accessibility, Best Practices), and failing audit items with numeric evidence.
   - **Direct HTML/HTTP/Security Inspector**: HTTP status, HTTPS enforcement, HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, `<title>`, `<meta description>`, canonical tag, `robots.txt`, `sitemap.xml`, viewport meta, heading hierarchy (`h1`), image `alt` coverage, broken/mixed-content hints.
5. **Deterministic Scoring & Top-5 Prioritization**:
   - Compute category scores (`performance`, `seo`, `mobile`, `security`, `ux`) and weighted `overall_score` solely from real telemetry.
   - Rank all verified findings by severity (`critical`, `high`, `medium`, `low`) and impact; mark the top 5 for initial display while storing all verified findings.
6. **AI Recommendation Generation** (if `ai_recommendations_enabled === true`):
   - Pass *only* the verified findings JSON + target domain to Gemini (`gemini-helium`) using structured JSON output.
   - Record token usage and latency in `ai_usage_logs`.
   - If Gemini fails or is disabled, persist the deterministic audit report gracefully with `ai_status = 'skipped' | 'failed'`.
7. **Persistence & Response**:
   - Store the complete audit in `audits` and `audit_issues` in Supabase; return `{ auditId, slug }` for redirect to `/report/[id]`.

### 4.2 Lead Capture Flow (`POST /api/leads`)
1. Validate customer name, business name, website URL, email, WhatsApp number, required service, message, and optional `audit_id` via Zod.
2. Persist to `leads` table in Supabase with status `'new'`.
3. Return confirmation + configured agency WhatsApp deep-link (`https://wa.me/...`) pre-filled with context.

### 4.3 Admin Console Flow (`/admin/*`)
1. Protected by Supabase Auth session check in Next.js middleware and server-side role verification (`admin_users` / `profiles.role = 'admin'`).
2. Reads aggregated metrics (`total_scans`, `total_leads`, `ai_usage_logs`, recent audits), updates lead statuses (`new`, `contacted`, `qualified`, `converted`, `archived`), and updates `platform_settings` (scan toggle, rate limits, AI toggle, agency contact/WhatsApp).

---

## 5. Complete Folder Structure

```text
sitecheck-ai/
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── components.json
├── SYSTEM_ARCHITECTURE.md
├── DATABASE_SCHEMA.md
├── PROJECT_ROADMAP.md
├── SECURITY_PLAN.md
├── PROJECT_PROGRESS.md
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_policies.sql
│   │   └── 003_seed_settings.sql
│   └── config.toml
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, fonts, metadata
│   │   ├── globals.css                 # Tailwind + custom design tokens
│   │   ├── page.tsx                    # Public SaaS landing page (dark navy/violet)
│   │   ├── report/
│   │   │   └── [id]/
│   │   │       ├── page.tsx            # Light-themed audit report dashboard
│   │   │       └── loading.tsx
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   │   └── page.tsx            # Admin login page
│   │   │   ├── layout.tsx              # Admin shell & auth guard
│   │   │   ├── page.tsx                # Overview KPIs & charts
│   │   │   ├── audits/
│   │   │   │   └── page.tsx            # Recent audits table
│   │   │   ├── leads/
│   │   │   │   └── page.tsx            # Lead CRM & status management
│   │   │   └── settings/
│   │   │       └── page.tsx            # Platform toggles, limits, WhatsApp config
│   │   └── api/
│   │       ├── health/
│   │       │   └── route.ts            # Liveness check
│   │       ├── scan/
│   │       │   └── route.ts            # POST: SSRF-safe scan + PSI + AI
│   │       ├── audits/
│   │       │   └── [id]/
│   │       │       ├── route.ts        # GET: Fetch audit report
│   │       │       └── pdf/
│   │       │           └── route.ts    # GET: Stream generated PDF report
│   │       ├── leads/
│   │       │   └── route.ts            # POST: Submit consultation lead
│   │       └── admin/
│   │           ├── stats/route.ts      # GET: Scan, lead, AI usage stats
│   │           ├── leads/[id]/route.ts # PATCH: Update lead status/notes
│   │           └── settings/route.ts   # GET/PATCH: Platform settings
│   ├── components/
│   │   ├── ui/                         # shadcn/ui primitives
│   │   ├── landing/                    # Hero scanner, how-it-works, features, sample report, CTA
│   │   ├── report/                     # Score gauges, category cards, top-5 issues, AI panel, PDF button
│   │   ├── leads/                      # Consultation modal/form, WhatsApp CTA
│   │   └── admin/                      # KPI cards, tables, settings form, nav
│   ├── lib/
│   │   ├── env.ts                      # Server-side typed env validation (Zod)
│   │   ├── supabase/
│   │   │   ├── client.ts               # Browser client (anon key only)
│   │   │   ├── server.ts               # Server Component / Route client
│   │   │   └── admin.ts                # Service-role client (server-only)
│   │   ├── security/
│   │   │   ├── ssrf.ts                 # URL normalization, DNS & IP range blocking
│   │   │   ├── safe-fetch.ts           # Redirect-validated fetch with timeouts
│   │   │   └── rate-limit.ts           # IP rate limiting & concurrency semaphore
│   │   ├── audit/
│   │   │   ├── orchestrator.ts         # Coordinates PSI + HTML/Security checks
│   │   │   ├── pagespeed.ts            # Google PageSpeed Insights API v5 client
│   │   │   ├── html-inspector.ts       # Cheerio/DOM SEO, UX & mobile checks
│   │   │   ├── security-inspector.ts   # TLS, headers, mixed-content checks
│   │   │   ├── scorer.ts               # Deterministic category & overall scoring
│   │   │   └── types.ts                # Strict audit & finding interfaces
│   │   ├── ai/
│   │   │   ├── gemini.ts               # @google/genai client & grounded prompt
│   │   │   └── schemas.ts              # Zod schema for AI recommendations
│   │   ├── pdf/
│   │   │   └── report-document.tsx     # Branded PDF report template
│   │   └── validation/
│   │       ├── scan.ts                 # URL & scan request schemas
│   │       ├── lead.ts                 # Lead submission schemas
│   │       └── settings.ts             # Admin settings schemas
│   ├── middleware.ts                   # Admin route protection & security headers
│   └── types/
│       └── database.ts                 # Generated Supabase TypeScript types
└── tests/
    ├── security/
    │   └── ssrf.test.ts                # Private IP, localhost, redirect, DNS tests
    ├── audit/
    │   └── scorer.test.ts              # Deterministic scoring & top-5 ranking tests
    └── validation/
        └── schemas.test.ts             # Input validation tests
```

---

## 6. External API Credentials & Environment Variables

| Variable | Visibility | Required | Source / Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Public | Yes | Canonical base URL (e.g., `http://localhost:3000` or production domain) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Supabase Anonymous/Publishable Key (RLS-enforced) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Yes | Privileged Supabase key for server-side audit writes & admin stats |
| `GOOGLE_PAGESPEED_API_KEY` | **Server-Only** | Yes | Google Cloud API key with PageSpeed Insights API enabled |
| `GEMINI_API_KEY` | **Server-Only** | Yes | Google AI Studio / Gemini API key for `@google/genai` |
| `GEMINI_MODEL` | **Server-Only** | Optional | Defaults to `gemini-helium` |
| `SCAN_TIMEOUT_MS` | **Server-Only** | Optional | Global scan timeout in ms (default `25000`) |
| `MAX_CONCURRENT_SCANS` | **Server-Only** | Optional | Per-instance concurrent scan cap (default `5`) |
| `RATE_LIMIT_MAX_REQUESTS` | **Server-Only** | Optional | Default fallback scan limit per window (overridable in DB) |
| `RATE_LIMIT_WINDOW_SECONDS` | **Server-Only** | Optional | Sliding window duration in seconds |
