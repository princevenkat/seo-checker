import PDFDocument from "pdfkit";
import type {
  AiRecommendationRow,
  AuditIssueRow,
  AuditReportRow,
  SiteSettingsRow,
} from "@/types/database";

export interface PdfBranding {
  companyName: string;
  websiteUrl: string;
  contactEmail: string | null;
  whatsappNumber: string | null;
  primaryNavy: string;
  accentViolet: string;
}

export interface GenerateAuditPdfInput {
  report: AuditReportRow;
  issues: AuditIssueRow[];
  aiRecommendations: AiRecommendationRow[];
  aiSummaryOverview: string | null;
  settings: Partial<SiteSettingsRow> | null;
}

const COLORS = {
  navy: "#060918",
  navyElevated: "#0f172a",
  violet: "#7c3aed",
  purple: "#9333ea",
  slate900: "#0f172a",
  slate700: "#334155",
  slate500: "#64748b",
  slate200: "#e2e8f0",
  slate50: "#f8fafc",
  white: "#ffffff",
  emerald: "#10b981",
  amber: "#f59e0b",
  orange: "#ea580c",
  rose: "#e11d48",
};

function sanitizePdfText(raw: unknown, maxLen = 1200): string {
  if (raw === null || raw === undefined) return "";
  const str = String(raw)
    // Strip control chars except newline/tab
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    // Replace common non-WinAnsi symbols/emojis with safe ASCII equivalents
    .replace(/[✓✔]/g, "[OK]")
    .replace(/[✗✘]/g, "[X]")
    .replace(/[–—]/g, "-")
    .replace(/→/g, "->")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, "");
  return str.length > maxLen ? `${str.slice(0, maxLen - 3)}...` : str;
}

function scoreColor(score: number | null): string {
  if (score === null) return COLORS.slate500;
  if (score >= 80) return COLORS.emerald;
  if (score >= 60) return COLORS.violet;
  if (score >= 40) return COLORS.amber;
  return COLORS.rose;
}

function severityColor(sev: string): string {
  switch (sev.toLowerCase()) {
    case "critical":
      return COLORS.rose;
    case "high":
      return COLORS.orange;
    case "medium":
      return COLORS.amber;
    default:
      return COLORS.slate500;
  }
}

function formatMs(ms: number | null | undefined): string {
  if (typeof ms !== "number") return "Unavailable";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

function ensureSpace(doc: PDFKit.PDFDocument, neededHeight: number): void {
  const bottomLimit = doc.page.height - 68;
  if (doc.y + neededHeight > bottomLimit) {
    doc.addPage();
    doc.y = 64;
  }
}

function drawSectionHeading(
  doc: PDFKit.PDFDocument,
  kicker: string,
  title: string
): void {
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor(COLORS.violet)
    .text(sanitizePdfText(kicker.toUpperCase()), 48, doc.y);
  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .fillColor(COLORS.slate900)
    .text(sanitizePdfText(title), 48, doc.y + 4);
  doc
    .moveTo(48, doc.y + 6)
    .lineTo(doc.page.width - 48, doc.y + 6)
    .lineWidth(1)
    .strokeColor(COLORS.slate200)
    .stroke();
  doc.y += 16;
}

function drawScoreBarRow(
  doc: PDFKit.PDFDocument,
  label: string,
  score: number | null
): void {
  const startY = doc.y;
  const barX = 210;
  const barWidth = 280;
  doc
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .fillColor(COLORS.slate900)
    .text(sanitizePdfText(label), 48, startY + 2, { width: 155 });

  doc
    .roundedRect(barX, startY + 4, barWidth, 10, 5)
    .fillColor(COLORS.slate200)
    .fill();

  if (score !== null) {
    const filledW = Math.max(6, Math.round((Math.min(100, Math.max(0, score)) / 100) * barWidth));
    doc
      .roundedRect(barX, startY + 4, filledW, 10, 5)
      .fillColor(scoreColor(score))
      .fill();
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .fillColor(scoreColor(score))
    .text(score !== null ? `${score}/100` : "Unavailable", 502, startY + 2, {
      width: 60,
      align: "right",
    });

  doc.y = startY + 26;
}

function drawCircularGauge(
  doc: PDFKit.PDFDocument,
  cx: number,
  cy: number,
  radius: number,
  score: number | null,
  darkBg: boolean
): void {
  doc
    .lineWidth(10)
    .strokeColor(darkBg ? "#1e293b" : COLORS.slate200)
    .circle(cx, cy, radius)
    .stroke();

  if (score !== null) {
    const pct = Math.max(0, Math.min(100, score)) / 100;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + pct * Math.PI * 2;
    const segments = Math.max(2, Math.round(pct * 48));
    doc.lineWidth(10).lineCap("round").strokeColor(scoreColor(score));
    for (let i = 0; i < segments; i += 1) {
      const a1 = startAngle + (i / segments) * (endAngle - startAngle);
      const a2 = startAngle + ((i + 1) / segments) * (endAngle - startAngle);
      doc
        .moveTo(cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius)
        .lineTo(cx + Math.cos(a2) * radius, cy + Math.sin(a2) * radius)
        .stroke();
    }
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(26)
    .fillColor(darkBg ? COLORS.white : COLORS.slate900)
    .text(score !== null ? String(score) : "N/A", cx - 40, cy - 16, {
      width: 80,
      align: "center",
    });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(darkBg ? "#94a3b8" : COLORS.slate500)
    .text(score !== null ? "OUT OF 100" : "UNAVAILABLE", cx - 40, cy + 14, {
      width: 80,
      align: "center",
    });
}

function drawKeyValueTable(
  doc: PDFKit.PDFDocument,
  rows: { label: string; value: string }[]
): void {
  for (const row of rows) {
    ensureSpace(doc, 28);
    const y = doc.y;
    doc
      .rect(48, y, doc.page.width - 96, 24)
      .fillColor(COLORS.slate50)
      .fill();
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor(COLORS.slate700)
      .text(sanitizePdfText(row.label), 56, y + 7, { width: 220, lineBreak: false });
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.slate900)
      .text(sanitizePdfText(row.value), 284, y + 7, {
        width: doc.page.width - 340,
      });
    doc.y = Math.max(doc.y + 4, y + 27);
  }
}

function drawIssueBlock(
  doc: PDFKit.PDFDocument,
  indexLabel: string,
  issue: AuditIssueRow
): void {
  const ev = (issue.evidence ?? {}) as Record<string, unknown>;
  const recommendedFix =
    typeof ev.recommended_fix === "string"
      ? ev.recommended_fix
      : "Review this finding with your development team.";
  const evidenceText = JSON.stringify(
    Object.fromEntries(
      Object.entries(ev).filter(
        ([k]) => k !== "recommended_fix" && k !== "source"
      )
    )
  );

  ensureSpace(doc, 115);
  const startY = doc.y;

  doc
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .fillColor(COLORS.slate900)
    .text(
      sanitizePdfText(`${indexLabel}. ${issue.title}`),
      48,
      startY,
      { width: doc.page.width - 180 }
    );

  // Severity pill
  const sevLabel = issue.severity.toUpperCase();
  doc
    .roundedRect(doc.page.width - 122, startY - 1, 74, 16, 4)
    .fillColor(severityColor(issue.severity))
    .fill();
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(COLORS.white)
    .text(sevLabel, doc.page.width - 122, startY + 3, {
      width: 74,
      align: "center",
    });

  doc.y = Math.max(doc.y + 4, startY + 20);
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(COLORS.slate500)
    .text(
      sanitizePdfText(
        `Category: ${issue.category.toUpperCase()} | Rule: ${issue.rule_id}`
      ),
      48,
      doc.y
    );
  doc.y += 4;
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor(COLORS.slate700)
    .text(sanitizePdfText(`Finding: ${issue.description}`), 48, doc.y, {
      width: doc.page.width - 96,
    });
  doc.y += 3;
  if (evidenceText && evidenceText !== "{}") {
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(COLORS.slate500)
      .text(sanitizePdfText(`Evidence: ${evidenceText}`, 320), 48, doc.y, {
        width: doc.page.width - 96,
      });
    doc.y += 3;
  }
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor(COLORS.violet)
    .text(sanitizePdfText(`Recommended Fix: ${recommendedFix}`), 48, doc.y, {
      width: doc.page.width - 96,
    });

  doc.y += 10;
  doc
    .moveTo(48, doc.y)
    .lineTo(doc.page.width - 48, doc.y)
    .lineWidth(0.5)
    .strokeColor(COLORS.slate200)
    .stroke();
  doc.y += 10;
}

export async function generateAuditPdfBuffer(
  input: GenerateAuditPdfInput
): Promise<Buffer> {
  const { report, issues, aiRecommendations, aiSummaryOverview, settings } =
    input;

  const branding: PdfBranding = {
    companyName: "SiteCheck AI",
    websiteUrl: process.env.NEXT_PUBLIC_APP_URL || "https://sitecheck.ai",
    contactEmail: settings?.company_email?.trim() || null,
    whatsappNumber: settings?.whatsapp_number?.trim() || null,
    primaryNavy: COLORS.navy,
    accentViolet: COLORS.violet,
  };

  const scannedUrl = sanitizePdfText(report.final_url || report.target_url, 300);
  const auditDate = new Date(
    report.completed_at || report.created_at
  ).toUTCString();

  const telemetry = (report.telemetry ?? {}) as {
    mobilePerformanceScore?: number | null;
    desktopPerformanceScore?: number | null;
    mobileLabMetrics?: Record<string, number | null> | null;
    desktopLabMetrics?: Record<string, number | null> | null;
    seoFacts?: Record<string, unknown> | null;
    securitySummary?: {
      httpsEnabled?: boolean;
      httpRedirectsToHttps?: boolean | null;
      headers?: Record<string, boolean>;
      mixedContentCount?: number;
    } | null;
  };

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      bufferPages: true,
      info: {
        Title: `SiteCheck AI Audit Report - ${scannedUrl}`,
        Author: branding.companyName,
        Subject: "Website Health, Performance, SEO, Mobile, Security & UX Audit",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", (err) => reject(err));

    // =========================================================================
    // PAGE 1: COVER
    // =========================================================================
    doc.rect(0, 0, doc.page.width, doc.page.height).fill(COLORS.navy);
    doc.rect(0, 0, 10, doc.page.height).fill(COLORS.violet);

    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor("#c4b5fd")
      .text("SITECHECK AI  |  WEBSITE MICROSCOPE", 48, 64);

    doc
      .font("Helvetica-Bold")
      .fontSize(30)
      .fillColor(COLORS.white)
      .text("Website Health &\nOptimization Audit Report", 48, 120, {
        width: 480,
      });

    doc
      .font("Helvetica")
      .fontSize(12)
      .fillColor("#cbd5e1")
      .text(
        "Evidence-backed diagnostics across Performance, Technical SEO, Mobile Experience, Security, and User Experience.",
        48,
        215,
        { width: 460 }
      );

    drawCircularGauge(
      doc,
      doc.page.width / 2,
      370,
      62,
      report.overall_score,
      true
    );
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#e2e8f0")
      .text("OVERALL WEBSITE HEALTH SCORE", 48, 452, {
        width: doc.page.width - 96,
        align: "center",
      });

    doc
      .roundedRect(48, 520, doc.page.width - 96, 115, 10)
      .fillColor("#0f172a")
      .fill();
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor("#a78bfa")
      .text("AUDITED WEBSITE", 68, 540);
    doc
      .font("Helvetica-Bold")
      .fontSize(13)
      .fillColor(COLORS.white)
      .text(scannedUrl, 68, 556, { width: doc.page.width - 136 });
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor("#94a3b8")
      .text(`Audit Date: ${auditDate}`, 68, 595)
      .text(`Report ID: ${report.id}`, 68, 611);

    const contactLine = [
      branding.contactEmail ? `Email: ${branding.contactEmail}` : null,
      branding.whatsappNumber ? `WhatsApp: ${branding.whatsappNumber}` : null,
    ]
      .filter(Boolean)
      .join("   |   ");
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#94a3b8")
      .text(
        sanitizePdfText(
          contactLine || `${branding.companyName} (${branding.websiteUrl})`
        ),
        48,
        doc.page.height - 64,
        { width: doc.page.width - 96, align: "center" }
      );

    // =========================================================================
    // PAGE 2: EXECUTIVE SUMMARY
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 01", "Executive Summary");

    doc
      .font("Helvetica")
      .fontSize(10.5)
      .fillColor(COLORS.slate700)
      .text(
        sanitizePdfText(
          `This audit evaluated ${scannedUrl} using Google PageSpeed Insights v5 (Lighthouse), HTML/DOM inspection, and non-invasive HTTP security header checks. ${issues.length} verified issue(s) were recorded.`
        ),
        48,
        doc.y,
        { width: doc.page.width - 96 }
      );
    doc.y += 18;

    drawScoreBarRow(doc, "Overall Website Health", report.overall_score);
    drawScoreBarRow(doc, "Performance", report.performance_score);
    drawScoreBarRow(doc, "Technical SEO", report.seo_score);
    drawScoreBarRow(doc, "Mobile Experience", report.mobile_score);
    drawScoreBarRow(doc, "Security Posture", report.security_score);
    drawScoreBarRow(doc, "User Experience", report.ux_score);

    doc.y += 12;
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(COLORS.slate900)
      .text("Top Improvement Priorities", 48, doc.y);
    doc.y += 8;

    const topIssues = issues.filter((i) => i.is_top_issue).slice(0, 5);
    const priorities = topIssues.length > 0 ? topIssues : issues.slice(0, 5);
    if (priorities.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(COLORS.slate500)
        .text("No critical issues flagged across completed checks.", 48, doc.y);
    } else {
      for (const [idx, item] of priorities.entries()) {
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor(COLORS.slate700)
          .text(
            sanitizePdfText(
              `${idx + 1}. [${item.severity.toUpperCase()}] ${item.title}`
            ),
            54,
            doc.y,
            { width: doc.page.width - 108 }
          );
        doc.y += 5;
      }
    }

    // =========================================================================
    // PAGE 3: PERFORMANCE ANALYSIS
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 02", "Performance Analysis");

    const activeMetrics =
      telemetry.mobileLabMetrics &&
      typeof telemetry.mobileLabMetrics.lcpMs === "number"
        ? { label: "Mobile Lighthouse Lab Metrics", m: telemetry.mobileLabMetrics }
        : telemetry.desktopLabMetrics
          ? {
              label: "Desktop Lighthouse Lab Metrics",
              m: telemetry.desktopLabMetrics,
            }
          : { label: "Lighthouse Lab Metrics", m: null };

    drawKeyValueTable(doc, [
      {
        label: "Performance Category Score",
        value:
          report.performance_score !== null
            ? `${report.performance_score}/100`
            : "Unavailable",
      },
      {
        label: "Mobile PageSpeed Score",
        value:
          typeof telemetry.mobilePerformanceScore === "number"
            ? `${telemetry.mobilePerformanceScore}/100`
            : "Unavailable",
      },
      {
        label: "Desktop PageSpeed Score",
        value:
          typeof telemetry.desktopPerformanceScore === "number"
            ? `${telemetry.desktopPerformanceScore}/100`
            : "Unavailable",
      },
      {
        label: `${activeMetrics.label} - LCP`,
        value: formatMs(activeMetrics.m?.lcpMs),
      },
      {
        label: `${activeMetrics.label} - FCP`,
        value: formatMs(activeMetrics.m?.fcpMs),
      },
      {
        label: `${activeMetrics.label} - CLS`,
        value:
          typeof activeMetrics.m?.cls === "number"
            ? String(activeMetrics.m.cls)
            : "Unavailable",
      },
      {
        label: `${activeMetrics.label} - TBT`,
        value: formatMs(activeMetrics.m?.tbtMs),
      },
      {
        label: `${activeMetrics.label} - Speed Index`,
        value: formatMs(activeMetrics.m?.speedIndexMs),
      },
      {
        label: `${activeMetrics.label} - TTFB`,
        value: formatMs(activeMetrics.m?.ttfbMs),
      },
    ]);

    doc.y += 10;
    const perfIssues = issues.filter((i) => i.category === "performance");
    for (const [idx, item] of perfIssues.slice(0, 4).entries()) {
      drawIssueBlock(doc, `P${idx + 1}`, item);
    }

    // =========================================================================
    // PAGE 4: SEO ANALYSIS
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 03", "SEO Analysis");

    const seoFacts = telemetry.seoFacts ?? {};
    drawKeyValueTable(doc, [
      {
        label: "SEO Category Score",
        value:
          report.seo_score !== null ? `${report.seo_score}/100` : "Unavailable",
      },
      {
        label: "Page Title",
        value:
          typeof seoFacts.title === "string" && seoFacts.title
            ? `${seoFacts.title} (${seoFacts.titleLength ?? 0} chars)`
            : "Missing",
      },
      {
        label: "Meta Description Length",
        value:
          typeof seoFacts.metaDescriptionLength === "number"
            ? `${seoFacts.metaDescriptionLength} chars`
            : "Unavailable",
      },
      {
        label: "Canonical Tag Present",
        value: seoFacts.hasCanonical ? "Yes" : "No",
      },
      {
        label: "H1 Heading Count",
        value:
          typeof seoFacts.h1Count === "number"
            ? String(seoFacts.h1Count)
            : "Unavailable",
      },
      {
        label: "Noindex Directive",
        value: seoFacts.hasNoindex ? "Detected" : "Not detected",
      },
      {
        label: "robots.txt / XML Sitemap",
        value: `robots.txt: ${seoFacts.robotsTxtPresent ? "Found" : "Not found"} | sitemap: ${seoFacts.sitemapPresent ? "Found" : "Not found"}`,
      },
    ]);

    doc.y += 10;
    const seoIssues = issues.filter((i) => i.category === "seo");
    for (const [idx, item] of seoIssues.slice(0, 4).entries()) {
      drawIssueBlock(doc, `SEO-${idx + 1}`, item);
    }

    // =========================================================================
    // PAGE 5: MOBILE EXPERIENCE
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 04", "Mobile Experience");

    drawKeyValueTable(doc, [
      {
        label: "Mobile Category Score",
        value:
          report.mobile_score !== null
            ? `${report.mobile_score}/100`
            : "Unavailable",
      },
      {
        label: "Viewport Meta Tag",
        value: seoFacts.hasViewportMeta ? "Configured (width=device-width)" : "Missing/Incomplete",
      },
      {
        label: "Responsive Images (srcset/picture)",
        value: `${seoFacts.responsiveImagesCount ?? 0} of ${seoFacts.totalImages ?? 0} images`,
      },
    ]);

    doc.y += 10;
    const mobileIssues = issues.filter((i) => i.category === "mobile");
    if (mobileIssues.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(COLORS.slate500)
        .text("No mobile-specific issues were flagged in this scan.", 48, doc.y);
    } else {
      for (const [idx, item] of mobileIssues.entries()) {
        drawIssueBlock(doc, `M${idx + 1}`, item);
      }
    }

    // =========================================================================
    // PAGE 6: SECURITY ANALYSIS
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 05", "Security Analysis");

    const sec = telemetry.securitySummary;
    const hdrs = sec?.headers ?? {};
    drawKeyValueTable(doc, [
      {
        label: "Security Category Score",
        value:
          report.security_score !== null
            ? `${report.security_score}/100`
            : "Unavailable",
      },
      { label: "HTTPS Enabled", value: sec?.httpsEnabled ? "Yes" : "No" },
      {
        label: "HTTP -> HTTPS Redirect",
        value:
          sec?.httpRedirectsToHttps === true
            ? "Yes"
            : sec?.httpRedirectsToHttps === false
              ? "No"
              : "Unverified",
      },
      { label: "HSTS Header", value: hdrs.hsts ? "Present" : "Missing" },
      { label: "Content-Security-Policy", value: hdrs.csp ? "Present" : "Missing" },
      {
        label: "X-Content-Type-Options",
        value: hdrs.xContentTypeOptions ? "nosniff" : "Missing",
      },
      {
        label: "Referrer-Policy / Permissions-Policy",
        value: `Referrer: ${hdrs.referrerPolicy ? "Present" : "Missing"} | Permissions: ${hdrs.permissionsPolicy ? "Present" : "Missing"}`,
      },
      {
        label: "Mixed Content References",
        value: String(sec?.mixedContentCount ?? 0),
      },
    ]);

    doc.y += 10;
    const secIssues = issues.filter((i) => i.category === "security");
    for (const [idx, item] of secIssues.slice(0, 4).entries()) {
      drawIssueBlock(doc, `SEC-${idx + 1}`, item);
    }

    // =========================================================================
    // PAGE 7: USER EXPERIENCE
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 06", "User Experience & Heuristics");

    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.slate500)
      .text(
        "Note: UX findings combine Lighthouse accessibility telemetry with conservative static HTML heuristics. Automated checks cannot fully evaluate visual design or human conversion quality.",
        48,
        doc.y,
        { width: doc.page.width - 96 }
      );
    doc.y += 14;

    drawKeyValueTable(doc, [
      {
        label: "User Experience Score",
        value:
          report.ux_score !== null ? `${report.ux_score}/100` : "Unavailable",
      },
      {
        label: "Semantic <nav> Landmark",
        value: seoFacts.hasNavLandmark ? "Detected" : "Not detected",
      },
      {
        label: "Form Inputs Missing Labels",
        value: `${seoFacts.formsInputsMissingLabel ?? 0} of ${seoFacts.formsInputsTotal ?? 0}`,
      },
    ]);

    doc.y += 10;
    const uxIssues = issues.filter((i) => i.category === "ux");
    for (const [idx, item] of uxIssues.entries()) {
      drawIssueBlock(doc, `UX-${idx + 1}`, item);
    }

    // =========================================================================
    // PAGE 8: TOP 5 CRITICAL & IMPORTANT ISSUES
    // =========================================================================
    doc.addPage();
    doc.y = 64;
    drawSectionHeading(doc, "Section 07", "Top 5 Critical & Priority Issues");

    for (const [idx, item] of priorities.entries()) {
      drawIssueBlock(doc, `#${idx + 1}`, item);
    }

    // =========================================================================
    // GEMINI AI RECOMMENDATIONS (OMITTED GRACEFULLY IF UNAVAILABLE)
    // =========================================================================
    const completedAi = aiRecommendations.filter(
      (r) => r.generation_status === "completed"
    );
    if (completedAi.length > 0) {
      doc.addPage();
      doc.y = 64;
      drawSectionHeading(
        doc,
        "Section 08 • AI-Generated Analysis",
        "Gemini AI Recommendations & Roadmap"
      );

      if (completedAi[0].summary_headline) {
        doc
          .font("Helvetica-Bold")
          .fontSize(12)
          .fillColor(COLORS.slate900)
          .text(sanitizePdfText(completedAi[0].summary_headline), 48, doc.y, {
            width: doc.page.width - 96,
          });
        doc.y += 6;
      }

      if (aiSummaryOverview) {
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor(COLORS.slate700)
          .text(sanitizePdfText(aiSummaryOverview), 48, doc.y, {
            width: doc.page.width - 96,
          });
        doc.y += 14;
      }

      const phases: { key: AiRecommendationRow["roadmap_phase"]; label: string }[] = [
        { key: "immediate", label: "Roadmap Phase 1: Fix Immediately" },
        { key: "this_week", label: "Roadmap Phase 2: Improve This Week" },
        { key: "long_term", label: "Roadmap Phase 3: Long-term Improvements" },
      ];

      for (const phase of phases) {
        const group = completedAi.filter((r) => r.roadmap_phase === phase.key);
        if (group.length === 0) continue;
        ensureSpace(doc, 40);
        doc
          .font("Helvetica-Bold")
          .fontSize(10.5)
          .fillColor(COLORS.violet)
          .text(phase.label, 48, doc.y);
        doc.y += 4;
        for (const item of group) {
          doc
            .font("Helvetica")
            .fontSize(9.5)
            .fillColor(COLORS.slate700)
            .text(
              sanitizePdfText(`- ${item.title || item.recommended_fix}`),
              56,
              doc.y,
              { width: doc.page.width - 104 }
            );
          doc.y += 3;
        }
        doc.y += 8;
      }

      for (const [idx, rec] of completedAi.entries()) {
        ensureSpace(doc, 110);
        doc
          .font("Helvetica-Bold")
          .fontSize(10.5)
          .fillColor(COLORS.slate900)
          .text(
            sanitizePdfText(
              `AI Recommendation #${idx + 1}: ${rec.title || rec.recommended_fix} [${rec.priority || "Priority"}]`
            ),
            48,
            doc.y,
            { width: doc.page.width - 96 }
          );
        doc.y += 4;
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor(COLORS.slate500)
          .text(
            sanitizePdfText(
              `Estimated Effort: ${rec.estimated_effort || "Assessment"} | ${rec.requires_developer ? "Developer Recommended" : "Quick Config"}`
            ),
            48,
            doc.y
          );
        doc.y += 4;
        doc
          .font("Helvetica")
          .fontSize(9.5)
          .fillColor(COLORS.slate700)
          .text(
            sanitizePdfText(`Business Impact: ${rec.business_impact}`),
            48,
            doc.y,
            { width: doc.page.width - 96 }
          );
        doc.y += 4;
        doc
          .font("Helvetica-Bold")
          .fontSize(9.5)
          .fillColor(COLORS.violet)
          .text(
            sanitizePdfText(`Recommended Action: ${rec.recommended_fix}`),
            48,
            doc.y,
            { width: doc.page.width - 96 }
          );
        doc.y += 4;

        if (Array.isArray(rec.implementation_steps)) {
          for (const [sIdx, step] of rec.implementation_steps.entries()) {
            ensureSpace(doc, 18);
            doc
              .font("Helvetica")
              .fontSize(9)
              .fillColor(COLORS.slate700)
              .text(sanitizePdfText(`${sIdx + 1}. ${step}`), 58, doc.y, {
                width: doc.page.width - 106,
              });
            doc.y += 2;
          }
        }
        doc.y += 10;
      }
    }

    // =========================================================================
    // REMAINING AUDIT FINDINGS (COMPLETE LIST)
    // =========================================================================
    const remainingIssues = issues.filter(
      (i) => !priorities.some((p) => p.id === i.id)
    );
    if (remainingIssues.length > 0) {
      doc.addPage();
      doc.y = 64;
      drawSectionHeading(
        doc,
        "Appendix",
        `Additional Verified Findings (${remainingIssues.length})`
      );
      for (const [idx, item] of remainingIssues.entries()) {
        drawIssueBlock(doc, `#${priorities.length + idx + 1}`, item);
      }
    }

    // =========================================================================
    // PROFESSIONAL SERVICES CTA BLOCK
    // =========================================================================
    ensureSpace(doc, 95);
    const ctaY = doc.y + 8;
    const ctaUrl = `${branding.websiteUrl.replace(/\/$/, "")}/contact?url=${encodeURIComponent(
      report.final_url || report.target_url
    )}&auditId=${encodeURIComponent(report.id)}&source=pdf_report`;
    doc
      .roundedRect(48, ctaY, doc.page.width - 96, 78, 8)
      .fillColor(COLORS.navy)
      .fill();
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(COLORS.white)
      .text("Need Help Fixing These Issues?", 66, ctaY + 16);
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor("#cbd5e1")
      .text(
        "Request a professional consultation with our web engineering team:",
        66,
        ctaY + 34,
        { width: doc.page.width - 132 }
      );
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#c4b5fd")
      .text(sanitizePdfText(ctaUrl, 240), 66, ctaY + 50, {
        width: doc.page.width - 132,
        link: ctaUrl,
        underline: true,
      });

    // =========================================================================
    // RUNNING HEADERS & FOOTERS ON CONTENT PAGES (PAGES 2..N)
    // =========================================================================
    const range = doc.bufferedPageRange();
    const totalPages = range.count;
    for (let i = 1; i < totalPages; i += 1) {
      doc.switchToPage(i);
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.slate500)
        .text(
          sanitizePdfText(`${branding.companyName} Audit Report  |  ${scannedUrl}`, 100),
          48,
          28,
          { width: doc.page.width - 96, lineBreak: false }
        );
      doc
        .moveTo(48, 42)
        .lineTo(doc.page.width - 48, 42)
        .lineWidth(0.5)
        .strokeColor(COLORS.slate200)
        .stroke();

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.slate500)
        .text(
          sanitizePdfText(
            contactLine || `${branding.companyName} (${branding.websiteUrl})`
          ),
          48,
          doc.page.height - 36,
          { width: 340, lineBreak: false }
        )
        .text(`Page ${i + 1} of ${totalPages}`, doc.page.width - 148, doc.page.height - 36, {
          width: 100,
          align: "right",
          lineBreak: false,
        });
    }

    doc.end();
  });
}
