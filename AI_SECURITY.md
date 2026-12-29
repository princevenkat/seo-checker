# SiteCheck AI — AI Security Controls (M4)

1. **Server-Side Only**: `GEMINI_API_KEY` is never exposed to client code or logged.
2. **No Raw HTML to LLM**: Only sanitized, structured `audit_issues` records are serialized.
3. **Prompt Injection Isolation**: Untrusted findings are fenced in `<UNTRUSTED_AUDIT_FINDINGS_JSON>` tags.
4. **Output Grounding**: Zod validates structure and `gemini.ts` rejects any recommendation whose `related_issue_id` is not in the report's verified `audit_issues` set.
5. **Rate Limiting**: `POST /api/ai/recommendations` enforces per-IP burst limits (`10` req / `10` min).
