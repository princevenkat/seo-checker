-- =============================================================================
-- SiteCheck AI — M2 Incremental Migration: Minimum Required Role Grants
-- Fixes: "permission denied for table admin_users" for service_role
-- =============================================================================

-- Ensure schema usage is granted
GRANT USAGE ON SCHEMA public TO service_role, authenticated;

-- Grant minimum required table privileges to service_role (server-side APIs & scripts)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.admin_users,
  public.websites,
  public.audit_reports,
  public.audit_issues,
  public.ai_recommendations,
  public.leads,
  public.scan_usage,
  public.site_settings
TO service_role;

-- Ensure authenticated role has only RLS-gated table privileges (RLS enforces is_active_admin())
GRANT SELECT ON TABLE
  public.admin_users,
  public.websites,
  public.audit_reports,
  public.audit_issues,
  public.ai_recommendations,
  public.leads,
  public.scan_usage,
  public.site_settings
TO authenticated;

GRANT UPDATE ON TABLE
  public.leads,
  public.site_settings
TO authenticated;

-- Explicitly ensure anon has no direct table privileges on sensitive tables
REVOKE ALL ON TABLE
  public.admin_users,
  public.websites,
  public.audit_reports,
  public.audit_issues,
  public.ai_recommendations,
  public.leads,
  public.scan_usage,
  public.site_settings
FROM anon;

-- Restrict is_active_admin() execution to authenticated & service_role
REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated, service_role;
