-- =============================================================================
-- SiteCheck AI — M2 Initial Database Schema
-- Tables: admin_users, websites, audit_reports, audit_issues,
--         ai_recommendations, leads, scan_usage, site_settings
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. admin_users
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. websites
CREATE TABLE IF NOT EXISTS public.websites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  normalized_domain TEXT UNIQUE NOT NULL,
  canonical_url TEXT NOT NULL,
  first_scanned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_scanned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  total_scans INTEGER NOT NULL DEFAULT 0 CHECK (total_scans >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_websites_last_scanned
  ON public.websites (last_scanned_at DESC);

CREATE TRIGGER trg_websites_updated_at
  BEFORE UPDATE ON public.websites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. audit_reports
CREATE TABLE IF NOT EXISTS public.audit_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  website_id UUID NOT NULL REFERENCES public.websites(id) ON DELETE CASCADE,
  target_url TEXT NOT NULL,
  final_url TEXT,
  http_status INTEGER,
  scan_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (scan_status IN ('pending', 'running', 'completed', 'failed')),
  error_message TEXT,
  overall_score INTEGER CHECK (overall_score BETWEEN 0 AND 100),
  performance_score INTEGER CHECK (performance_score BETWEEN 0 AND 100),
  seo_score INTEGER CHECK (seo_score BETWEEN 0 AND 100),
  mobile_score INTEGER CHECK (mobile_score BETWEEN 0 AND 100),
  security_score INTEGER CHECK (security_score BETWEEN 0 AND 100),
  ux_score INTEGER CHECK (ux_score BETWEEN 0 AND 100),
  telemetry JSONB NOT NULL DEFAULT '{}'::jsonb,
  scan_duration_ms INTEGER CHECK (scan_duration_ms >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_audit_reports_website_created
  ON public.audit_reports (website_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_reports_status_created
  ON public.audit_reports (scan_status, created_at DESC);

-- 4. audit_issues
CREATE TABLE IF NOT EXISTS public.audit_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_report_id UUID NOT NULL REFERENCES public.audit_reports(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('performance', 'seo', 'mobile', 'security', 'ux')),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  priority_rank INTEGER NOT NULL DEFAULT 100,
  is_top_issue BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_issues_report_rank
  ON public.audit_issues (audit_report_id, priority_rank ASC);

-- 5. ai_recommendations
CREATE TABLE IF NOT EXISTS public.ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_report_id UUID NOT NULL REFERENCES public.audit_reports(id) ON DELETE CASCADE,
  audit_issue_id UUID REFERENCES public.audit_issues(id) ON DELETE SET NULL,
  model TEXT NOT NULL,
  summary_headline TEXT,
  explanation TEXT NOT NULL,
  business_impact TEXT NOT NULL,
  recommended_fix TEXT NOT NULL,
  priority_order INTEGER NOT NULL DEFAULT 1,
  prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_recommendations_report
  ON public.ai_recommendations (audit_report_id, priority_order ASC);

-- 6. leads
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_report_id UUID REFERENCES public.audit_reports(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  requested_service TEXT NOT NULL,
  message TEXT NOT NULL,
  lead_status TEXT NOT NULL DEFAULT 'New'
    CHECK (lead_status IN ('New', 'Contacted', 'In Progress', 'Converted', 'Closed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_status_created
  ON public.leads (lead_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_created
  ON public.leads (created_at DESC);

CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. scan_usage
CREATE TABLE IF NOT EXISTS public.scan_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_report_id UUID REFERENCES public.audit_reports(id) ON DELETE SET NULL,
  ip_hash TEXT NOT NULL,
  normalized_domain TEXT NOT NULL,
  ai_used BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'success'
    CHECK (status IN ('success', 'blocked', 'rate_limited', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scan_usage_ip_created
  ON public.scan_usage (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scan_usage_created
  ON public.scan_usage (created_at DESC);

-- 8. site_settings (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  public_scanner_enabled BOOLEAN NOT NULL DEFAULT true,
  ai_recommendations_enabled BOOLEAN NOT NULL DEFAULT true,
  daily_scan_limit INTEGER NOT NULL DEFAULT 250 CHECK (daily_scan_limit >= 1 AND daily_scan_limit <= 100000),
  whatsapp_number TEXT NOT NULL DEFAULT '',
  company_email TEXT NOT NULL DEFAULT 'contact@sitecheck.ai',
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
