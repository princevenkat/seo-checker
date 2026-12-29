# SiteCheck AI — Gemini Integration (M4)

- **SDK**: Official `@google/genai` (`interactions.create`)
- **Default Model**: `gemini-helium` (configurable via `GEMINI_MODEL` env var and Admin Dashboard `site_settings.gemini_model`)
- **Server-Only**: `GEMINI_API_KEY` is read strictly in `src/lib/env.ts` (`getGeminiConfig()`) and never exposed to client bundles.
- **Structured Output**: Uses `response_format: { type: "text", mime_type: "application/json", schema: AI_RESPONSE_JSON_SCHEMA }` with `store: false`, `temperature: 0.2`, `25s` timeout, and controlled 429 retry.
- **Graceful Degradation**: If Gemini fails or is disabled in `site_settings`, the M3 audit report remains fully accessible.
