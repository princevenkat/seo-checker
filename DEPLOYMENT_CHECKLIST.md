# SiteCheck AI — Production Deployment Checklist

1. **Supabase Migrations**: Confirm `001` through `006` have been executed in Supabase SQL Editor.
2. **Admin Provisioning**: Confirm at least one active `super_admin` exists in `public.admin_users`.
3. **Vercel Environment Variables**:
   - Public: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Server-Only: `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_PAGESPEED_API_KEY` (or `PAGESPEED_API_KEY`), `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-helium`
   - Optional Email Alerts: `RESEND_API_KEY`, `LEAD_NOTIFICATION_EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`
4. **Admin Settings (`/admin`)**: Configure `whatsapp_number` and `company_email` so WhatsApp CTAs and PDF branding display your live agency details.
5. **Post-Deploy Smoke Check**: Verify `GET /api/health` returns `200 OK` (`database: "connected"`).
