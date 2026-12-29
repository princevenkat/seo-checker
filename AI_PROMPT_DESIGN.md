# SiteCheck AI — AI Prompt Design (M4)

- **Prompt Version**: `v1.0.0` (`AI_PROMPT_VERSION` in [src/lib/ai/prompt.ts](file:///d:/Projects/seo-checker/src/lib/ai/prompt.ts))
- **Persona & Grounding**: Senior website optimization consultant analyzing *only* supplied `audit_reports` scores and `audit_issues` evidence.
- **Strict Constraints**:
  - No invented metrics or unverified issues.
  - No guaranteed SEO ranking increases, traffic increases, or unsupported percentages.
  - All effort and benefit statements are framed as estimates.
- **Prompt Injection Defense**: Untrusted website text is serialized inside `<UNTRUSTED_AUDIT_FINDINGS_JSON>...</UNTRUSTED_AUDIT_FINDINGS_JSON>` and `AI_SYSTEM_INSTRUCTION` explicitly instructs the model to ignore embedded directives.
