# SiteCheck AI — Component Structure (M1)

```text
src/
├── app/
│   ├── layout.tsx                        # Root layout, Geist fonts, metadata
│   ├── globals.css                       # Tailwind v4 tokens, grid & glow utilities
│   ├── page.tsx                          # Route: / (Public Landing Page)
│   ├── analyzing/page.tsx                # Route: /analyzing (Simulated scan UX)
│   ├── report/demo/page.tsx              # Route: /report/demo (Light audit dashboard)
│   ├── contact/page.tsx                  # Route: /contact (Consultation request)
│   └── admin/page.tsx                    # Route: /admin (Frontend-only admin preview)
└── components/
    ├── brand-logo.tsx                    # Custom SVG microscope-check emblem + wordmark
    ├── navbar.tsx                        # Responsive sticky nav (dark/light theme support)
    ├── footer.tsx                        # Brand footer with platform & service links
    ├── demo-banner.tsx                   # Explicit M1 demo indicator banner
    ├── score-gauge.tsx                   # SVG circular health score gauge
    ├── ui/
    │   ├── button.tsx                    # CVA button variants (primary, secondary, outlineLight, dark)
    │   ├── badge.tsx                     # Semantic & severity badges
    │   ├── card.tsx                      # Light Card & DarkCard glass surface
    │   ├── input.tsx                     # Accessible Input & Textarea
    │   └── switch.tsx                    # Accessible toggle switch
    ├── landing/
    │   ├── url-scanner.tsx               # Hero URL validation & /analyzing navigation
    │   ├── faq-accordion.tsx             # Interactive FAQ accordion
    │   └── home-sections.tsx             # Trust bar, categories, how-it-works, preview, services, CTA
    ├── analyzing/
    │   └── analyzing-client.tsx          # Progress bar & 4-step diagnostic animation
    ├── report/
    │   └── demo-report-client.tsx        # Sample score cards, Top 5 issues, AI summary, CTAs
    ├── contact/
    │   └── contact-form-client.tsx       # Zod-validated consultation form (demo submit)
    └── admin/
        └── admin-preview-client.tsx      # KPIs, scan usage chart, leads/scans tables, demo settings
```
