# SiteCheck AI — AI Usage & Cost Controls (M4)

1. **Admin Kill Switch**: `site_settings.ai_recommendations_enabled` disables Gemini generation immediately (`403`).
2. **Caching & Deduplication**: `getOrGenerateAiRecommendations()` reuses stored `completed` rows for `(audit_report_id, prompt_version)` without calling Gemini again.
3. **Daily Cap**: `site_settings.daily_ai_limit` caps daily AI generations (`429`).
4. **Admin-Only Regeneration**: `POST /api/ai/recommendations/[reportId]/regenerate` requires `requireAdminApi()`.
5. **Token Telemetry**: `prompt_tokens` and `completion_tokens` are recorded on `ai_recommendations` and aggregated in `/admin`.
