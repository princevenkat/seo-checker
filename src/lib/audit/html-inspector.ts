import * as cheerio from "cheerio";
import { safeFetch } from "@/lib/security/safe-fetch";
import type { HtmlAuditResult, VerifiedIssue } from "@/lib/audit/types";

export async function runHtmlAudit(params: {
  finalUrl: string;
  htmlBody: string;
  skipNetworkSubchecks?: boolean;
}): Promise<HtmlAuditResult> {
  const { finalUrl, htmlBody, skipNetworkSubchecks = false } = params;
  const parsedUrl = new URL(finalUrl);
  const origin = parsedUrl.origin;
  const $ = cheerio.load(htmlBody);

  const issues: VerifiedIssue[] = [];
  let seoScore = 100;
  let mobileScore = 100;
  let uxScore = 100;

  // 1. Page Title
  const titleText = $("head > title").first().text().trim() || null;
  const titleLength = titleText ? titleText.length : 0;
  if (!titleText) {
    seoScore -= 18;
    uxScore -= 10;
    issues.push({
      ruleId: "seo-missing-title",
      category: "seo",
      severity: "critical",
      title: "Missing Page <title> Tag",
      description:
        "No <title> element was found in the document <head>.",
      recommendedFix:
        "Add a unique, descriptive <title> tag between 30 and 60 characters.",
      source: "html_crawler",
      evidence: { title: null, titleLength: 0 },
    });
  } else if (titleLength < 20 || titleLength > 65) {
    seoScore -= 6;
    issues.push({
      ruleId: "seo-title-length",
      category: "seo",
      severity: "low",
      title: `Page Title Length (${titleLength} chars) Outside Ideal Range`,
      description:
        "Search engines typically display 30–60 characters before truncating.",
      recommendedFix:
        "Refine the <title> tag to concisely describe the page within 30–60 characters.",
      source: "html_crawler",
      evidence: { title: titleText, titleLength, idealRange: "30-60" },
    });
  }

  // 2. Meta Description
  const metaDesc =
    $('meta[name="description"]').attr("content")?.trim() || "";
  const metaDescriptionLength = metaDesc.length;
  if (!metaDesc) {
    seoScore -= 15;
    issues.push({
      ruleId: "seo-missing-meta-description",
      category: "seo",
      severity: "high",
      title: "Missing Meta Description",
      description:
        "No <meta name=\"description\"> tag was found on this page.",
      recommendedFix:
        "Add a compelling 120–155 character meta description summarizing the page offer.",
      source: "html_crawler",
      evidence: { metaDescriptionLength: 0 },
    });
  } else if (metaDescriptionLength < 50 || metaDescriptionLength > 165) {
    seoScore -= 4;
    issues.push({
      ruleId: "seo-meta-description-length",
      category: "seo",
      severity: "low",
      title: `Meta Description Length (${metaDescriptionLength} chars) Suboptimal`,
      description:
        "Meta descriptions outside 70–160 characters may be truncated or too sparse in search results.",
      recommendedFix:
        "Adjust the meta description to 120–155 characters.",
      source: "html_crawler",
      evidence: { metaDescriptionLength, idealRange: "70-160" },
    });
  }

  // 3. Canonical URL
  const canonicalHref = $('link[rel="canonical"]').attr("href")?.trim() || "";
  const hasCanonical = Boolean(canonicalHref);
  if (!hasCanonical) {
    seoScore -= 10;
    issues.push({
      ruleId: "seo-missing-canonical",
      category: "seo",
      severity: "medium",
      title: "Missing Canonical Link Tag",
      description:
        "No <link rel=\"canonical\"> tag was found in the document.",
      recommendedFix:
        "Add a self-referencing <link rel=\"canonical\" href=\"...\"> tag to consolidate ranking signals.",
      source: "html_crawler",
      evidence: { hasCanonical: false },
    });
  }

  // 4. H1 & Heading Hierarchy
  const h1Count = $("h1").length;
  if (h1Count === 0) {
    seoScore -= 12;
    uxScore -= 12;
    issues.push({
      ruleId: "seo-missing-h1",
      category: "seo",
      severity: "high",
      title: "Missing Main <h1> Heading",
      description:
        "No <h1> heading was found on the page.",
      recommendedFix:
        "Add a single clear <h1> headline describing the primary page topic.",
      source: "html_crawler",
      evidence: { h1Count: 0 },
    });
  } else if (h1Count > 1) {
    seoScore -= 5;
    issues.push({
      ruleId: "seo-multiple-h1",
      category: "seo",
      severity: "low",
      title: `Multiple <h1> Headings Detected (${h1Count})`,
      description:
        "The page contains more than one <h1> element.",
      recommendedFix:
        "Use one primary <h1> for the main page title and <h2>–<h6> for subsections.",
      source: "html_crawler",
      evidence: { h1Count },
    });
  }

  let prevLevel = 0;
  let headingHierarchySkipped = false;
  $("h1, h2, h3, h4, h5, h6").each((_, el) => {
    const level = Number(el.tagName.slice(1));
    if (prevLevel > 0 && level - prevLevel > 1) {
      headingHierarchySkipped = true;
    }
    prevLevel = level;
  });
  if (headingHierarchySkipped) {
    seoScore -= 4;
    issues.push({
      ruleId: "seo-heading-hierarchy",
      category: "seo",
      severity: "low",
      title: "Skipped Heading Hierarchy Levels",
      description:
        "Heading levels jump (for example <h1> directly to <h3>) without intermediate headings.",
      recommendedFix:
        "Structure headings sequentially (<h1> → <h2> → <h3>) for accessibility and crawl clarity.",
      source: "html_crawler",
      evidence: { headingHierarchySkipped: true },
    });
  }

  // 5. Image Alt Attributes & Responsive Images
  let totalImages = 0;
  let imagesMissingAlt = 0;
  let responsiveImagesCount = 0;
  $("img").each((_, el) => {
    totalImages += 1;
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") {
      imagesMissingAlt += 1;
    }
    if ($(el).attr("srcset") || $(el).closest("picture").length > 0) {
      responsiveImagesCount += 1;
    }
  });

  if (imagesMissingAlt > 0) {
    seoScore -= Math.min(12, imagesMissingAlt * 3);
    uxScore -= Math.min(12, imagesMissingAlt * 3);
    issues.push({
      ruleId: "seo-images-missing-alt",
      category: "seo",
      severity: imagesMissingAlt >= 3 ? "medium" : "low",
      title: `${imagesMissingAlt} of ${totalImages} Images Missing Alt Text`,
      description:
        "Images without descriptive alt attributes reduce accessibility and image-search context.",
      recommendedFix:
        "Add concise, descriptive `alt` attributes to informative images (or `alt=\"\"` for purely decorative ones).",
      source: "html_crawler",
      evidence: { totalImages, imagesMissingAlt },
    });
  }

  if (totalImages > 0 && responsiveImagesCount === 0) {
    mobileScore -= 10;
    issues.push({
      ruleId: "mobile-no-responsive-images",
      category: "mobile",
      severity: "medium",
      title: "Images Lack Responsive `srcset` or `<picture>` Sizing",
      description:
        `None of the ${totalImages} <img> elements use srcset or <picture> for mobile bandwidth optimization.`,
      recommendedFix:
        "Use `srcset`/`sizes` or Next.js `<Image>` to serve appropriately sized images to mobile screens.",
      source: "html_crawler",
      evidence: { totalImages, responsiveImagesCount },
    });
  }

  // 6. Robots Meta & Noindex
  const robotsMeta =
    $('meta[name="robots"]').attr("content")?.toLowerCase() || "";
  const hasNoindex = robotsMeta.includes("noindex");
  if (hasNoindex) {
    seoScore -= 25;
    issues.push({
      ruleId: "seo-noindex-directive",
      category: "seo",
      severity: "critical",
      title: "Page Contains `noindex` Robots Directive",
      description:
        `The <meta name="robots"> tag includes "noindex" (${robotsMeta}), instructing search engines not to index this URL.`,
      recommendedFix:
        "Remove `noindex` if this page is intended to appear in search engine results.",
      source: "html_crawler",
      evidence: { robotsMeta },
    });
  }

  // 7. Open Graph Metadata
  const hasOgTitle = Boolean($('meta[property="og:title"]').attr("content")?.trim());
  const hasOgDesc = Boolean($('meta[property="og:description"]').attr("content")?.trim());
  const hasOgImage = Boolean($('meta[property="og:image"]').attr("content")?.trim());
  const hasOpenGraph = hasOgTitle && hasOgDesc && hasOgImage;
  if (!hasOpenGraph) {
    seoScore -= 5;
    issues.push({
      ruleId: "seo-incomplete-open-graph",
      category: "seo",
      severity: "low",
      title: "Incomplete Open Graph Social Sharing Metadata",
      description:
        "One or more Open Graph tags (og:title, og:description, og:image) are missing.",
      recommendedFix:
        "Add og:title, og:description, and og:image tags so links preview cleanly when shared.",
      source: "html_crawler",
      evidence: { hasOgTitle, hasOgDesc, hasOgImage },
    });
  }

  // 8. Viewport Meta Tag (Mobile)
  const viewportContent =
    $('meta[name="viewport"]').attr("content")?.toLowerCase() || "";
  const hasViewportMeta =
    Boolean(viewportContent) && viewportContent.includes("width=device-width");
  if (!hasViewportMeta) {
    mobileScore -= 35;
    issues.push({
      ruleId: "mobile-missing-viewport",
      category: "mobile",
      severity: "critical",
      title: "Missing or Incomplete Mobile Viewport Meta Tag",
      description:
        "No <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> tag was detected.",
      recommendedFix:
        "Add `<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />` inside <head>.",
      source: "html_crawler",
      evidence: { viewportContent: viewportContent || null },
    });
  }

  // 9. UX Conservative Heuristics
  const hasNavLandmark =
    $("nav").length > 0 || $('[role="navigation"]').length > 0;
  if (!hasNavLandmark) {
    uxScore -= 12;
    issues.push({
      ruleId: "ux-missing-nav-landmark",
      category: "ux",
      severity: "low",
      title: "Heuristic: No Semantic <nav> Landmark Detected",
      description:
        "Automated heuristic check: no <nav> or role=\"navigation\" landmark was found in the initial HTML.",
      recommendedFix:
        "Wrap primary navigation links in a semantic `<nav>` element for clarity and keyboard/screen-reader navigation.",
      source: "ux_heuristic",
      evidence: { hasNavLandmark: false, heuristic: true },
    });
  }

  let formsInputsTotal = 0;
  let formsInputsMissingLabel = 0;
  $("input, select, textarea").each((_, el) => {
    const type = ($(el).attr("type") || "").toLowerCase();
    if (["hidden", "submit", "button", "reset", "image"].includes(type)) return;
    formsInputsTotal += 1;
    const id = $(el).attr("id");
    const hasAria =
      Boolean($(el).attr("aria-label")?.trim()) ||
      Boolean($(el).attr("aria-labelledby")?.trim());
    const hasWrappingLabel = $(el).closest("label").length > 0;
    const hasForLabel = id ? $(`label[for="${id}"]`).length > 0 : false;
    if (!hasAria && !hasWrappingLabel && !hasForLabel) {
      formsInputsMissingLabel += 1;
    }
  });

  if (formsInputsMissingLabel > 0) {
    uxScore -= Math.min(15, formsInputsMissingLabel * 5);
    issues.push({
      ruleId: "ux-form-inputs-missing-labels",
      category: "ux",
      severity: "medium",
      title: `Heuristic: ${formsInputsMissingLabel} Form Field(s) Missing Explicit Labels`,
      description:
        "Automated heuristic check: form inputs lack associated <label> or aria-label attributes.",
      recommendedFix:
        "Associate every form input with a visible `<label for=\"...\">` or `aria-label`.",
      source: "ux_heuristic",
      evidence: { formsInputsTotal, formsInputsMissingLabel, heuristic: true },
    });
  }

  const hasPrimaryCtaSignal =
    $("button, a[href*='contact'], a[href*='book'], a[href*='get-started'], a[href*='signup'], a[href*='demo'], input[type='submit']").length > 0;
  if (!hasPrimaryCtaSignal) {
    uxScore -= 8;
    issues.push({
      ruleId: "ux-unclear-cta-signal",
      category: "ux",
      severity: "low",
      title: "Heuristic: No Clear Primary Action Button Detected in Static HTML",
      description:
        "Automated heuristic check: no obvious <button> or action link was found in initial HTML (note: client-rendered SPAs may mount buttons after JS hydration).",
      recommendedFix:
        "Ensure a clear, high-contrast primary call-to-action is visible above the fold.",
      source: "ux_heuristic",
      evidence: { hasPrimaryCtaSignal: false, heuristic: true },
    });
  }

  // 10. Optional Network Subchecks: robots.txt, sitemap.xml, and up to 5 internal links
  let robotsTxtPresent: boolean | null = null;
  let sitemapPresent: boolean | null = null;
  let internalLinksChecked = 0;
  const brokenInternalLinks: string[] = [];

  if (!skipNetworkSubchecks) {
    // robots.txt
    let sitemapFromRobots: string | null = null;
    try {
      const robotsRes = await safeFetch(`${origin}/robots.txt`, {
        timeoutMs: 4000,
        maxBytes: 256 * 1024,
      });
      robotsTxtPresent = robotsRes.status >= 200 && robotsRes.status < 300;
      const match = robotsRes.body.match(/^sitemap:\s*(.+)$/im);
      if (match?.[1]) sitemapFromRobots = match[1].trim();
    } catch {
      robotsTxtPresent = false;
    }

    if (!robotsTxtPresent) {
      seoScore -= 4;
      issues.push({
        ruleId: "seo-missing-robots-txt",
        category: "seo",
        severity: "low",
        title: "robots.txt File Not Found",
        description:
          "No accessible /robots.txt file returned HTTP 2xx (note: this does not mean the site is unindexed).",
        recommendedFix:
          "Add a `/robots.txt` file specifying crawl rules and your XML sitemap location.",
        source: "html_crawler",
        evidence: { robotsTxtUrl: `${origin}/robots.txt`, present: false },
      });
    }

    // sitemap.xml
    const sitemapUrl = sitemapFromRobots || `${origin}/sitemap.xml`;
    try {
      const smRes = await safeFetch(sitemapUrl, {
        method: "HEAD",
        timeoutMs: 4000,
      });
      sitemapPresent = smRes.status >= 200 && smRes.status < 300;
    } catch {
      sitemapPresent = false;
    }

    if (!sitemapPresent) {
      seoScore -= 4;
      issues.push({
        ruleId: "seo-missing-sitemap",
        category: "seo",
        severity: "low",
        title: "XML Sitemap Not Found at Default Location",
        description:
          `Checked ${sitemapUrl} without an HTTP 2xx response (note: this does not mean the site is unindexed).`,
        recommendedFix:
          "Publish an XML sitemap at `/sitemap.xml` and reference it in `/robots.txt`.",
        source: "html_crawler",
        evidence: { sitemapUrl, present: false },
      });
    }

    // Sample up to 5 unique same-origin internal links
    const internalLinks = new Set<string>();
    $("a[href]").each((_, el) => {
      if (internalLinks.size >= 5) return;
      const href = $(el).attr("href")?.trim();
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      try {
        const resolved = new URL(href, finalUrl);
        if (resolved.origin === origin && resolved.toString() !== finalUrl) {
          internalLinks.add(resolved.toString());
        }
      } catch {
        // Ignore malformed href
      }
    });

    for (const link of internalLinks) {
      internalLinksChecked += 1;
      try {
        const res = await safeFetch(link, { method: "HEAD", timeoutMs: 4000 });
        if (res.status >= 400) {
          brokenInternalLinks.push(`${link} (HTTP ${res.status})`);
        }
      } catch {
        // Do not mark timeout/blocked as confirmed 404
      }
    }

    if (brokenInternalLinks.length > 0) {
      seoScore -= 10;
      uxScore -= 10;
      issues.push({
        ruleId: "seo-broken-internal-links",
        category: "seo",
        severity: "high",
        title: `${brokenInternalLinks.length} Broken Internal Link(s) Verified`,
        description:
          "Sampled internal links returned HTTP 4xx/5xx error responses.",
        recommendedFix:
          "Update or remove broken internal links so visitors and crawlers do not hit dead ends.",
        source: "html_crawler",
        evidence: { brokenInternalLinks },
      });
    }
  }

  return {
    available: true,
    seoScore: Math.max(0, Math.min(100, seoScore)),
    mobileScore: Math.max(0, Math.min(100, mobileScore)),
    uxScore: Math.max(0, Math.min(100, uxScore)),
    facts: {
      title: titleText,
      titleLength,
      metaDescriptionLength,
      hasCanonical,
      h1Count,
      headingHierarchySkipped,
      totalImages,
      imagesMissingAlt,
      responsiveImagesCount,
      hasViewportMeta,
      hasNoindex,
      robotsTxtPresent,
      sitemapPresent,
      hasOpenGraph,
      internalLinksChecked,
      brokenInternalLinks,
      hasNavLandmark,
      formsInputsTotal,
      formsInputsMissingLabel,
      hasPrimaryCtaSignal,
    },
    issues,
  };
}
