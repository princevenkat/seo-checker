export type Severity = "critical" | "high" | "medium" | "low";

export type AuditCategoryKey =
  | "performance"
  | "seo"
  | "mobile"
  | "security"
  | "ux";

export interface DemoIssue {
  id: string;
  category: AuditCategoryKey;
  severity: Severity;
  title: string;
  explanation: string;
  businessImpact: string;
  recommendation: string;
  evidenceLabel: string;
}

export interface DemoAuditReport {
  isDemo: true;
  targetUrl: string;
  scannedAtLabel: string;
  overallScore: number;
  categories: {
    key: AuditCategoryKey;
    label: string;
    score: number;
    summary: string;
  }[];
  topIssues: DemoIssue[];
  aiSummary: {
    headline: string;
    overview: string;
    priorityOrder: string[];
  };
}

export const SAMPLE_AUDIT_REPORT: DemoAuditReport = {
  isDemo: true,
  targetUrl: "https://northstar-bakery-demo.com",
  scannedAtLabel: "Sample Audit Snapshot • Illustrative Demo Data",
  overallScore: 64,
  categories: [
    {
      key: "performance",
      label: "Performance",
      score: 52,
      summary: "Large unoptimized hero images delay Largest Contentful Paint (4.3s).",
    },
    {
      key: "seo",
      label: "SEO",
      score: 68,
      summary: "Missing meta descriptions on key service pages and duplicate H1 tags.",
    },
    {
      key: "mobile",
      label: "Mobile Experience",
      score: 61,
      summary: "Tap targets below 44px and horizontal overflow on 375px viewports.",
    },
    {
      key: "security",
      label: "Security",
      score: 58,
      summary: "Missing Content-Security-Policy and Strict-Transport-Security headers.",
    },
    {
      key: "ux",
      label: "User Experience",
      score: 81,
      summary: "Clear navigation structure, but primary CTA contrast is slightly low.",
    },
  ],
  topIssues: [
    {
      id: "issue-1",
      category: "performance",
      severity: "critical",
      title: "Uncompressed Hero Images Slowing Mobile Page Load (LCP 4.3s)",
      explanation:
        "Three above-the-fold PNG/JPEG images total 3.8 MB without WebP/AVIF compression or responsive srcset sizing.",
      businessImpact:
        "Pages taking over 3 seconds on mobile lose up to 40% of visitors before they ever see your headline or offer.",
      recommendation:
        "Convert hero assets to AVIF/WebP, enforce width/height attributes, and preload the primary LCP image.",
      evidenceLabel: "Sample Metric: LCP 4.3s (Target ≤ 2.5s)",
    },
    {
      id: "issue-2",
      category: "security",
      severity: "critical",
      title: "Missing HTTP Security Headers (HSTS & CSP)",
      explanation:
        "The server response omits Strict-Transport-Security and Content-Security-Policy headers.",
      businessImpact:
        "Leaves visitor sessions exposed to downgrade attacks and cross-site script injection, lowering browser trust.",
      recommendation:
        "Configure HSTS with preload and deploy a strict Content-Security-Policy at your CDN or Next.js edge layer.",
      evidenceLabel: "Sample Header Check: 2/6 core headers present",
    },
    {
      id: "issue-3",
      category: "seo",
      severity: "high",
      title: "Missing Meta Descriptions & Canonical Tags on Landing Pages",
      explanation:
        "Key commercial pages lack unique <meta name=\"description\"> and rel=\"canonical\" tags.",
      businessImpact:
        "Search engines auto-generate awkward snippets and may split ranking equity across duplicate URL variants.",
      recommendation:
        "Author unique 140–155 character meta descriptions and add self-referencing canonical tags to every indexable route.",
      evidenceLabel: "Sample DOM Check: 0/1 canonical tag found",
    },
    {
      id: "issue-4",
      category: "mobile",
      severity: "high",
      title: "Crowded Tap Targets & Minor Horizontal Scroll on Mobile",
      explanation:
        "Footer links and pricing filter pills sit closer than 8px apart, and a wide table triggers horizontal overflow at 375px.",
      businessImpact:
        "Mobile visitors mis-tap navigation items and abandon checkout or enquiry forms out of frustration.",
      recommendation:
        "Enforce minimum 44x44px touch targets and wrap wide data tables in responsive containers.",
      evidenceLabel: "Sample Viewport Check: 375px overflow detected",
    },
    {
      id: "issue-5",
      category: "ux",
      severity: "medium",
      title: "Render-Blocking Third-Party Scripts Delaying Interactivity",
      explanation:
        "Chat widget and legacy analytics scripts load synchronously in the document <head>.",
      businessImpact:
        "Delays first click responsiveness when visitors try to open menus or submit enquiry forms.",
      recommendation:
        "Defer non-critical third-party scripts or load them after hydration using async/idle strategies.",
      evidenceLabel: "Sample Script Check: 3 blocking scripts in <head>",
    },
  ],
  aiSummary: {
    headline:
      "Fixing image weight and mobile layout will unlock the fastest conversion lift.",
    overview:
      "Based on this sample report, your core brand messaging is strong, but slow mobile load times (4.3s LCP) and missing SEO metadata are likely suppressing organic traffic and enquiry rates. Addressing the top 3 items first can typically be completed in a focused 1-week optimization sprint.",
    priorityOrder: [
      "1. Compress hero media & defer blocking scripts (Immediate speed + bounce-rate win)",
      "2. Add missing meta descriptions & canonical tags (Search visibility protection)",
      "3. Enforce HSTS/CSP security headers & fix mobile touch targets (Trust & mobile UX)",
    ],
  },
};

export interface DemoLead {
  id: string;
  customerName: string;
  businessName: string;
  websiteUrl: string;
  email: string;
  whatsapp: string;
  service: string;
  status: "new" | "contacted" | "qualified" | "converted";
  createdAt: string;
}

export const DEMO_ADMIN_LEADS: DemoLead[] = [
  {
    id: "LD-1042",
    customerName: "Elena Vance",
    businessName: "Vance Dental Studio",
    websiteUrl: "https://vancedental-demo.com",
    email: "elena@vancedental-demo.com",
    whatsapp: "+1 555 014 8821",
    service: "Website speed optimization",
    status: "qualified",
    createdAt: "2 hours ago",
  },
  {
    id: "LD-1041",
    customerName: "Marcus Thorne",
    businessName: "Thorne Logistics Group",
    websiteUrl: "https://thornelogistics-demo.io",
    email: "m.thorne@thornelogistics-demo.io",
    whatsapp: "+44 7700 900412",
    service: "Website redesign",
    status: "new",
    createdAt: "5 hours ago",
  },
  {
    id: "LD-1040",
    customerName: "Priya Nair",
    businessName: "Aura Boutique Hotels",
    websiteUrl: "https://aurahotels-demo.com",
    email: "priya@aurahotels-demo.com",
    whatsapp: "+91 98200 11223",
    service: "SEO optimization",
    status: "contacted",
    createdAt: "1 day ago",
  },
  {
    id: "LD-1039",
    customerName: "Daniel Brooks",
    businessName: "Brooks Legal Partners",
    websiteUrl: "https://brookslegal-demo.com",
    email: "dbrooks@brookslegal-demo.com",
    whatsapp: "+1 555 019 3304",
    service: "Mobile responsiveness",
    status: "converted",
    createdAt: "2 days ago",
  },
];

export const DEMO_ADMIN_SCANS = [
  {
    id: "SC-8821",
    domain: "vancedental-demo.com",
    score: 58,
    topCategoryRisk: "Performance",
    scannedAt: "18 mins ago",
  },
  {
    id: "SC-8820",
    domain: "thornelogistics-demo.io",
    score: 71,
    topCategoryRisk: "Security",
    scannedAt: "1 hour ago",
  },
  {
    id: "SC-8819",
    domain: "aurahotels-demo.com",
    score: 64,
    topCategoryRisk: "SEO",
    scannedAt: "3 hours ago",
  },
  {
    id: "SC-8818",
    domain: "northstar-bakery-demo.com",
    score: 64,
    topCategoryRisk: "Performance",
    scannedAt: "6 hours ago",
  },
];

export const DEMO_SCAN_USAGE_SERIES = [
  { day: "Mon", scans: 42 },
  { day: "Tue", scans: 58 },
  { day: "Wed", scans: 51 },
  { day: "Thu", scans: 76 },
  { day: "Fri", scans: 89 },
  { day: "Sat", scans: 64 },
  { day: "Sun", scans: 94 },
];
