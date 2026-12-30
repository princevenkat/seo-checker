# SiteCheck AI — Admin CRM Documentation (M6)

- **Pipeline Statuses**: `New`, `Contacted`, `Qualified`, `Proposal Sent`, `Won`, `Lost` (migration [006_m6_lead_crm.sql](file:///d:/Projects/seo-checker/supabase/migrations/006_m6_lead_crm.sql)).
- **Search, Filter, Sort & Pagination** (`GET /api/admin/leads`):
  - Search across `customer_name`, `business_name`, `email`, `website_url`.
  - Filter by `lead_status` and `lead_source`.
  - Sort by `newest`, `oldest`, or `priority` (`priority_score DESC`).
- **Lead Detail & Contact History** (`PATCH /api/admin/leads/[id]`):
  - Displays linked audit report (`/report/[audit_report_id]`), selected issues, priority score + transparent reason, preferred contact method, callback request flag, `next_follow_up_at`, `admin_notes`, and append-only `contact_history` log.
- **Security**: Protected by `requireAdminApi()` and Supabase RLS (`public.is_active_admin()`).
