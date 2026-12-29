# SiteCheck AI — PDF Report Architecture (M5)

- **Library**: Server-side `pdfkit` (`serverExternalPackages: ["pdfkit"]` in [next.config.ts](file:///d:/Projects/seo-checker/next.config.ts)).
- **Generator Module**: [src/lib/pdf/generator.ts](file:///d:/Projects/seo-checker/src/lib/pdf/generator.ts) (`generateAuditPdfBuffer()`).
- **Data Flow**:
  1. `GET /api/reports/[reportId]/pdf` validates UUID & per-IP rate limit.
  2. Fetches `audit_reports`, up to `100` `audit_issues`, up to `20` `completed` `ai_recommendations`, and `site_settings` from Supabase.
  3. Renders a multi-page branded PDF buffer in memory and returns `application/pdf` with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.
- **Security**: No service-role key exposure, no external image fetching, strict field length truncation, and WinAnsi/Unicode text sanitization.
