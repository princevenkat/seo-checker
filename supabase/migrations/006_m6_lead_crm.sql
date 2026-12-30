-- =============================================================================
-- SiteCheck AI — M6 Lead Generation, CRM & Conversion Analytics Migration
-- Additive & idempotent migration
-- =============================================================================

-- Map legacy M2 statuses cleanly before updating CHECK constraint
UPDATE public.leads SET lead_status = 'Qualified' WHERE lead_status = 'In Progress';
UPDATE public.leads SET lead_status = 'Won' WHERE lead_status = 'Converted';
UPDATE public.leads SET lead_status = 'Lost' WHERE lead_status = 'Closed';

ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS leads_lead_status_check;

ALTER TABLE public.leads
  ADD CONSTRAINT leads_lead_status_check
  CHECK (lead_status IN ('New', 'Contacted', 'Qualified', 'Proposal Sent', 'Won', 'Lost'));

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS preferred_contact_method TEXT NOT NULL DEFAULT 'Any'
    CHECK (preferred_contact_method IN ('Email', 'WhatsApp', 'Phone Call', 'Any')),
  ADD COLUMN IF NOT EXISTS requested_callback BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS selected_issues JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS lead_source TEXT NOT NULL DEFAULT 'contact_page',
  ADD COLUMN IF NOT EXISTS priority_score INTEGER NOT NULL DEFAULT 0 CHECK (priority_score BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS priority_label TEXT NOT NULL DEFAULT 'Medium'
    CHECK (priority_label IN ('High', 'Medium', 'Low')),
  ADD COLUMN IF NOT EXISTS priority_reason TEXT,
  ADD COLUMN IF NOT EXISTS next_follow_up_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS contact_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS notification_sent_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_leads_priority_created
  ON public.leads (priority_score DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_source
  ON public.leads (lead_source);
CREATE INDEX IF NOT EXISTS idx_leads_audit_report
  ON public.leads (audit_report_id);
