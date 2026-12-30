# SiteCheck AI — Lead Generation Architecture (M6)

## Contextual Enquiry Entry Points
1. **Audit Report (`/report/[id]`)**: Top CTA (`source=report_page`) + per-issue `"Fix this issue with our team"` links (`issueId=...`).
2. **AI Recommendation Cards**: `"Request help for this fix"` links (`source=ai_recommendation&issueId=...`).
3. **PDF Report CTA**: Hyperlinked consultation block (`source=pdf_report`).
4. **Homepage (`/`)**: Service card enquiry links and final CTA.
5. **WhatsApp Integration**: [src/lib/leads/whatsapp.ts](file:///d:/Projects/seo-checker/src/lib/leads/whatsapp.ts) constructs prefilled `wa.me` links using `site_settings.whatsapp_number` with website URL, audit reference, requested service, and top issue titles (no private PII).

## Lead Capture & Protection (`POST /api/leads`)
- Zod validation ([src/lib/validation/schemas.ts](file:///d:/Projects/seo-checker/src/lib/validation/schemas.ts)).
- IP burst rate limit (`5` requests / `10` minutes) and `15`-minute duplicate `(email, website_url)` protection (`409 Conflict`).
- Verifies `auditReportId` existence before linking.
- Transparent Lead Priority scoring ([src/lib/leads/priority.ts](file:///d:/Projects/seo-checker/src/lib/leads/priority.ts)) and non-blocking admin email notifications ([src/lib/leads/notifications.ts](file:///d:/Projects/seo-checker/src/lib/leads/notifications.ts)) via `RESEND_API_KEY`.
