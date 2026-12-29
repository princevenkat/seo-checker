-- =============================================================================
-- SiteCheck AI — M2 Initial Seed Data (Idempotent)
-- =============================================================================

INSERT INTO public.site_settings (
  id,
  public_scanner_enabled,
  ai_recommendations_enabled,
  daily_scan_limit,
  whatsapp_number,
  company_email
)
VALUES (
  1,
  true,
  true,
  250,
  '',
  'contact@sitecheck.ai'
)
ON CONFLICT (id) DO NOTHING;
