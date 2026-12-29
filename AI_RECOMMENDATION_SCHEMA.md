# SiteCheck AI — AI Recommendation Schema (M4)

Validated by Zod (`aiRecommendationResponseSchema` in [src/lib/ai/schemas.ts](file:///d:/Projects/seo-checker/src/lib/ai/schemas.ts)) and persisted in `public.ai_recommendations` ([005_m4_ai_columns.sql](file:///d:/Projects/seo-checker/supabase/migrations/005_m4_ai_columns.sql)):

- `summary_headline`, `summary_overview`
- `recommendations[]`:
  - `recommendation_id`, `related_issue_id` (must match an existing `audit_issues.id`)
  - `category` (`performance | seo | mobile | security | ux`)
  - `priority` (`Critical | High | Medium | Low`)
  - `title`, `short_explanation`, `why_it_matters`, `recommended_action`
  - `implementation_steps[]`, `expected_benefit`
  - `estimated_effort` (`Quick fix | 1–3 hours | Half day | 1–2 days | Requires further assessment`)
  - `technical_complexity` (`Low | Medium | High`), `requires_developer` (`boolean`)
  - `business_impact`, `roadmap_phase` (`immediate | this_week | long_term`)
