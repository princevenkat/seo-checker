-- =============================================================================
-- SiteCheck AI — M4 Gemini AI Recommendations Schema Extensions
-- Additive & idempotent migration
-- =============================================================================

ALTER TABLE public.ai_recommendations
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS priority TEXT CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS why_it_matters TEXT,
  ADD COLUMN IF NOT EXISTS implementation_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS expected_benefit TEXT,
  ADD COLUMN IF NOT EXISTS estimated_effort TEXT,
  ADD COLUMN IF NOT EXISTS technical_complexity TEXT,
  ADD COLUMN IF NOT EXISTS requires_developer BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS roadmap_phase TEXT CHECK (roadmap_phase IN ('immediate', 'this_week', 'long_term')),
  ADD COLUMN IF NOT EXISTS prompt_version TEXT NOT NULL DEFAULT 'v1.0.0',
  ADD COLUMN IF NOT EXISTS generation_status TEXT NOT NULL DEFAULT 'completed'
    CHECK (generation_status IN ('completed', 'failed', 'skipped')),
  ADD COLUMN IF NOT EXISTS error_message TEXT;

CREATE INDEX IF NOT EXISTS idx_ai_recommendations_report_prompt
  ON public.ai_recommendations (audit_report_id, prompt_version, generation_status);

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS gemini_model TEXT NOT NULL DEFAULT 'gemini-helium',
  ADD COLUMN IF NOT EXISTS daily_ai_limit INTEGER NOT NULL DEFAULT 150
    CHECK (daily_ai_limit >= 1 AND daily_ai_limit <= 50000),
  ADD COLUMN IF NOT EXISTS ai_prompt_version TEXT NOT NULL DEFAULT 'v1.0.0';
