-- =============================================================================
-- SiteCheck AI — M2 Row Level Security (RLS) Policies
-- =============================================================================

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.websites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Helper: checks whether the current authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE auth_user_id = auth.uid()
      AND is_active = true
  );
$$;

-- admin_users: admins can read their own or active admin directory
CREATE POLICY "Admins can view admin_users"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- websites: admins can view tracked websites
CREATE POLICY "Admins can view websites"
  ON public.websites FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- audit_reports: admins can view all audit reports
CREATE POLICY "Admins can view audit_reports"
  ON public.audit_reports FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- audit_issues: admins can view all audit issues
CREATE POLICY "Admins can view audit_issues"
  ON public.audit_issues FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- ai_recommendations: admins can view all AI recommendations
CREATE POLICY "Admins can view ai_recommendations"
  ON public.ai_recommendations FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- leads: strict admin-only read and update (public inserts via validated server API)
CREATE POLICY "Admins can view leads"
  ON public.leads FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Admins can update leads"
  ON public.leads FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- scan_usage: admins can view scan usage logs
CREATE POLICY "Admins can view scan_usage"
  ON public.scan_usage FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

-- site_settings: admins can view and update singleton settings
CREATE POLICY "Admins can view site_settings"
  ON public.site_settings FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Admins can update site_settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());
