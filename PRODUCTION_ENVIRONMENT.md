# SiteCheck AI — Production Environment Variables (M8)

Configure these in **Vercel Project → Settings → Environment Variables** (Production & Preview):

## Public Variables (Safe for Browser)
- `NEXT_PUBLIC_APP_URL` — Canonical production URL (e.g., `https://your-domain.com`)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase Publishable / Anon Key

## Server-Only Secrets (NEVER prefix with `NEXT_PUBLIC_`)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase Secret / Service Role Key
- `GOOGLE_PAGESPEED_API_KEY` (or `PAGESPEED_API_KEY`) — Google PageSpeed Insights v5 API Key
- `GEMINI_API_KEY` — Google Gemini API Key
- `GEMINI_MODEL` — `gemini-helium` (default)
- `RESEND_API_KEY` *(optional)* — Resend API key for admin lead email alerts
- `LEAD_NOTIFICATION_EMAIL_FROM` *(optional)* — Verified sender address
- `ADMIN_NOTIFICATION_EMAIL` *(optional)* — Fallback admin alert recipient

## Supabase Auth URL Configuration
In **Supabase Dashboard → Authentication → URL Configuration**:
- Set **Site URL** to your production URL (`NEXT_PUBLIC_APP_URL`).
- Add `https://your-domain.com/**` to **Redirect URLs**.
