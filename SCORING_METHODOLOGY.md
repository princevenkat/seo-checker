# SiteCheck AI — Scoring Methodology (M3)

## Core Principles
1. **No Fabricated Scores**: Missing measurements are returned as `null` (`Unavailable` in the UI), never silently converted to `100`.
2. **Lab vs. Field Clarity**: PageSpeed Insights metrics (LCP, FCP, CLS, TBT, Speed Index, TTFB) are explicitly labelled as **Lighthouse Lab Metrics**, not CrUX real-user field data.

---

## Category Score Formulas (`0–100`)

| Category | Formula | Missing Data Behavior |
|---|---|---|
| **Performance** | Average of Mobile & Desktop Lighthouse `performance` scores | Uses whichever strategy is available; `null` if both fail |
| **SEO** | `60%` Lighthouse `seo` average + `40%` HTML SEO checks (`100` minus deductions for missing `<title>`, meta description, canonical, `<h1>`, `noindex`, missing alt, etc.) | Falls back to HTML SEO score alone if PSI is unavailable |
| **Mobile Experience** | `50%` Mobile Lighthouse `performance` + `50%` Mobile HTML checks (`viewport`, responsive images) minus `15` if Lighthouse `tap-targets` fails | Falls back to HTML Mobile score if PSI is unavailable |
| **Security** | `100` base minus weighted deductions for missing HTTPS (`-40`), missing HTTP→HTTPS redirect (`-10`), missing CSP (`-15`), HSTS (`-12`), `X-Content-Type-Options` (`-8`), `Referrer-Policy` (`-5`), `Permissions-Policy` (`-5`), and mixed content (`-15`) | `null` if HTML/header fetch fails |
| **User Experience** | `50%` Lighthouse `accessibility` average + `50%` conservative UX heuristics (missing `<title>`, `<h1>`, `<nav>`, unlabeled form inputs, broken links, CTA signal) | Falls back to UX heuristic score if PSI is unavailable |

---

## Overall Website Health Score
- Weighted average of **available** categories:
  - Performance (`30%`), SEO (`25%`), Mobile (`20%`), Security (`15%`), UX (`10%`).
- Requires **at least 3 available categories**; otherwise returns `null` (`Overall score unavailable`).

---

## Issue Ranking & Top 5 Selection
Issues are deduplicated by `ruleId` and sorted by severity (`critical > high > medium > low`). `priority_rank` (`1..N`) is assigned and `is_top_issue = true` marks the top 5 for initial display.
