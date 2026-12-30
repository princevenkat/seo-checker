# SiteCheck AI — Incident Response Runbook

1. **Scan Abuse / Quota Exhaustion**:
   - Sign in to `/admin` and toggle **Public Scanner** off (`public_scanner_enabled = false`) or lower **Daily Scan Limit**.
2. **Gemini API Cost / Error Spike**:
   - Sign in to `/admin` and toggle **AI Recommendations** off (`ai_recommendations_enabled = false`) or switch model to `gemini-3.5-flash-lite`; audit reports continue working normally.
3. **Suspected Key Compromise**:
   - Rotate `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GOOGLE_PAGESPEED_API_KEY`, or `RESEND_API_KEY` in Vercel Environment Variables and redeploy immediately.
4. **Unauthorized Admin Account**:
   - Set `is_active = false` on the row in `public.admin_users` and delete/disable the user in Supabase Auth.
