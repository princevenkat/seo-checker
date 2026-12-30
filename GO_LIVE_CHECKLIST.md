# SiteCheck AI — Go-Live & Rollback Checklist (M8)

## Pre-Launch Verification
- [x] Migrations `001`–`006` applied in Supabase.
- [x] Active `super_admin` in `public.admin_users`.
- [x] `robots.txt`, `sitemap.xml`, `metadataBase`, HSTS, and `vercel.json` committed.
- [x] `npm test` (`28/28`), `npm run typecheck`, `npm run lint`, and `npm run build` passed.
- [ ] Verify all Vercel Environment Variables match [PRODUCTION_ENVIRONMENT.md](./PRODUCTION_ENVIRONMENT.md).
- [ ] Update Supabase Auth **Site URL** and **Redirect URLs** to the production domain.
- [ ] Configure `whatsapp_number` and `company_email` in `/admin` → **Platform Settings**.
- [ ] Custom Domain: Point DNS (`A` / `CNAME` per Vercel Domains), wait for SSL provisioning, verify HTTP→HTTPS and `www`→apex canonical redirect.
- [ ] Run post-deploy smoke test on `https://<production-domain>/api/health` and `/`.

## Rollback Procedure
1. **Vercel Instant Rollback**: In **Vercel Dashboard → Deployments**, select the previous known-good deployment and click **Promote to Production**.
2. **Feature Kill Switches (Zero-Deploy)**: Sign in to `/admin` to disable `Public Scanner` or `AI Recommendations` immediately without redeploying.
3. **Database Safety**: All migrations `001`–`006` are additive; never drop tables during rollback.
