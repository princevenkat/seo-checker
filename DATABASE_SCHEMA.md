# SiteCheck AI — Database Schema (Supabase PostgreSQL)

## 1. Design Goals
- **Evidence-First Storage**: Persist normalized audit scores, raw telemetry snapshots (Core Web Vitals, security headers, SEO tags), and verified issues with exact evidence payloads.
- **SaaS-Ready Multi-Tenancy**: Include `organizations`, `profiles`, `plans`, and `subscriptions` tables plus nullable `organization_id` / `user_id` / `previous_audit_id` columns on `audits` so v2.0 can enable customer accounts, team workspaces, paid plans, and historical comparisons without breaking migrations.
- **Strict Row Level Security (RLS)**: Public users can never list all audits, read customer leads, or modify platform settings.

---

## 2. Entity Relationship Overview

```text
organizations (SaaS-ready) ──< profiles (auth.users)
       │                            │
       ├──< subscriptions >── plans │
       │                            │
       └──< audits ──< audit_issues │
              │                     │
              └──< leads            │
              └──< ai_usage_logs    │
```

---

## 3. Core Tables & SQL Definitions

### 3.1 `organizations` & `profiles` (SaaS-Ready + Admin Roles)
```sql
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  full_name TEXT,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'owner', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3.2 `plans` & `subscriptions` (SaaS-Ready Hooks — Inactive in v1.0)
```sql
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL, -- 'free', 'pro', 'agency'
  name TEXT NOT NULL,
  monthly_scan_limit INTEGER NOT NULL DEFAULT 10,
  ai_enabled BOOLEAN NOT NULL DEFAULT true,
  pdf_export_enabled BOOLEAN NOT NULL DEFAULT true,
  price_cents INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.plans(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'past_due', 'canceled')),
  external_customer_id TEXT,
  external_subscription_id TEXT,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3.3 `audits`
Stores each website scan, category scores, telemetry summary, and AI summary.
```sql
CREATE TABLE public.audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  previous_audit_id UUID REFERENCES public.audits(id) ON DELETE SET NULL,

  target_url TEXT NOT NULL,
  normalized_domain TEXT NOT NULL,
  final_url TEXT,
  http_status INTEGER,

  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  error_message TEXT,

  -- Scores (0-100)
  overall_score INTEGER CHECK (overall_score BETWEEN 0 AND 100),
  performance_score INTEGER CHECK (performance_score BETWEEN 0 AND 100),
  seo_score INTEGER CHECK (seo_score BETWEEN 0 AND 100),
  mobile_score INTEGER CHECK (mobile_score BETWEEN 0 AND 100),
  security_score INTEGER CHECK (security_score BETWEEN 0 AND 100),
  ux_score INTEGER CHECK (ux_score BETWEEN 0 AND 100),

  -- Verified telemetry JSONB (Core Web Vitals, headers, meta tags, PSI metrics)
  telemetry JSONB NOT NULL DEFAULT '{}'::jsonb,

  -- AI status & structured summary
  ai_status TEXT NOT NULL DEFAULT 'pending' CHECK (ai_status IN ('pending', 'completed', 'skipped', 'failed')),
  ai_summary JSONB,

  scan_duration_ms INTEGER,
  requester_ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_audits_domain_created ON public.audits (normalized_domain, created_at DESC);
CREATE INDEX idx_audits_created_at ON public.audits (created_at DESC);
CREATE INDEX idx_audits_status ON public.audits (status);
```

### 3.4 `audit_issues`
Normalized findings linked to an audit. `is_top_issue = true` marks the top 5 displayed initially.
```sql
CREATE TABLE public.audit_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id UUID NOT NULL REFERENCES public.audits(id) ON DELETE CASCADE,

  rule_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('performance', 'seo', 'mobile', 'security', 'ux')),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  title TEXT NOT NULL,
  technical_summary TEXT NOT NULL,

  -- Exact measured evidence (e.g., {"lcp_ms": 4820, "threshold_ms": 2500})
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,

  -- AI-enriched fields (nullable if AI disabled/failed)
  ai_explanation TEXT,
  ai_business_impact TEXT,
  ai_recommendation TEXT,
  ai_service_tag TEXT,

  priority_rank INTEGER NOT NULL DEFAULT 100,
  is_top_issue BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_issues_audit_rank ON public.audit_issues (audit_id, priority_rank ASC);
```

### 3.5 `leads`
Customer enquiries captured from audit reports or landing page CTAs.
```sql
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id UUID REFERENCES public.audits(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,

  customer_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  required_service TEXT NOT NULL,
  message TEXT,

  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'converted', 'archived')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_leads_status_created ON public.leads (status, created_at DESC);
```

### 3.6 `platform_settings`
Singleton configuration row (`id = 1`) managed from the Admin Dashboard.
```sql
CREATE TABLE public.platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  public_scanning_enabled BOOLEAN NOT NULL DEFAULT true,
  ai_recommendations_enabled BOOLEAN NOT NULL DEFAULT true,
  rate_limit_max_scans INTEGER NOT NULL DEFAULT 10,
  rate_limit_window_minutes INTEGER NOT NULL DEFAULT 60,
  max_concurrent_scans INTEGER NOT NULL DEFAULT 5,
  agency_name TEXT NOT NULL DEFAULT 'SiteCheck AI Studio',
  contact_email TEXT NOT NULL DEFAULT 'hello@example.com',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  whatsapp_default_message TEXT NOT NULL DEFAULT 'Hi! I would like help improving my website based on my SiteCheck AI audit report.',
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3.7 `ai_usage_logs` & `scan_rate_limits`
```sql
CREATE TABLE public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id UUID REFERENCES public.audits(id) ON DELETE SET NULL,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'skipped')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_usage_created ON public.ai_usage_logs (created_at DESC);

CREATE TABLE public.scan_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rate_limits_ip_created ON public.scan_rate_limits (ip_hash, created_at DESC);
```

---

## 4. Row Level Security (RLS) Strategy

Enable RLS on **all** tables (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`).

Helper function to check admin role safely:
```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;
```

| Table | Public / Anon | Authenticated Admin | Service Role (Server API) |
|---|---|---|---|
| `audits` | No list; `SELECT` only via server API by UUID | Full `SELECT` | Full access |
| `audit_issues` | `SELECT` only via server API by `audit_id` | Full `SELECT` | Full access |
| `leads` | No direct client `SELECT` | `SELECT`, `UPDATE` | `INSERT`, `SELECT`, `UPDATE` |
| `platform_settings` | Public non-sensitive config via server API | `SELECT`, `UPDATE` | Full access |
| `ai_usage_logs` | Denied | `SELECT` | Full access |
| `scan_rate_limits` | Denied | `SELECT` | Full access |
| `profiles` | Own profile `SELECT` (`id = auth.uid()`) | Full `SELECT` | Full access |
