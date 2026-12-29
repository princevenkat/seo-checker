# SiteCheck AI — Design System

## 1. Brand Positioning
- **Name**: SiteCheck AI
- **Positioning**: *Your Website. Under the Microscope.*
- **Tagline**: *Find Website Issues. Unlock Better Performance.*

---

## 2. Color Tokens
### Dark Surface System (Landing & Analyzing)
- **Primary Background**: `#060918` (deep navy / near-black)
- **Elevated Dark Section**: `#080d22` / `#0b1026`
- **Glass Card Surface**: `rgba(255, 255, 255, 0.03)` with `backdrop-blur-xl` and `border-white/10`
- **Primary Text**: `#f8fafc` (`text-white` / `text-slate-50`)
- **Secondary Text**: `#94a3b8` (`text-slate-400`)

### Light Workspace System (Audit Report, Contact, Admin)
- **Page Background**: `#f8fafc`
- **Card Surface**: `#ffffff` with `border-slate-200/80` and `shadow-sm`
- **Primary Text**: `#0f172a` (`text-slate-900`)
- **Secondary Text**: `#475569` (`text-slate-600`)

### Accent & Semantic Colors
- **Primary Gradient**: `from-violet-600 to-purple-600` (`#7c3aed` → `#9333ea`)
- **Severity — Critical**: Rose (`bg-rose-50 text-rose-700 border-rose-200`)
- **Severity — High**: Orange (`bg-orange-50 text-orange-700 border-orange-200`)
- **Severity — Medium**: Amber (`bg-amber-50 text-amber-700 border-amber-200`)
- **Severity — Low**: Sky (`bg-sky-50 text-sky-700 border-sky-200`)
- **Healthy / Converted**: Emerald (`#10b981`)

---

## 3. Typography & Spacing
- **Sans Font**: `Geist` (`--font-geist-sans`)
- **Mono Font**: `Geist Mono` (`--font-geist-mono`) for URLs, metrics, and progress percentages
- **Border Radius**: `rounded-xl` (inputs/buttons), `rounded-2xl` (cards), `rounded-3xl` (hero/CTA containers)
- **Breakpoints**: Mobile-first single-column (`< 640px`), Tablet (`sm`/`md` 2-column grids), Desktop (`lg`/`xl` 12-column & 3–4 column grids).
