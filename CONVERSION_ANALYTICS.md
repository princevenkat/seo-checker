# SiteCheck AI — Conversion Analytics (M6)

Computed from live Supabase `audit_reports` and `leads` tables in `GET /api/admin/stats`:

- **Total Scans**: Count of `audit_reports`.
- **Total Enquiries**: Count of `leads`.
- **New Leads**: Count of `leads` with `lead_status = 'New'`.
- **Qualified Leads**: Count of `leads` in `'Qualified'` or `'Proposal Sent'`.
- **Won Projects**: Count of `leads` with `lead_status = 'Won'`.
- **Scan-to-Lead Conversion Rate**: `(totalLeads / totalScans) * 100` (0% when `totalScans === 0`).
- **Lead Source Distribution**: Aggregated counts by `lead_source`.
- **Monthly Enquiry Trends**: 6-month UTC bucketed enquiry counts.
