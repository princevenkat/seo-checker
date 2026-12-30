import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://sitecheck.ai"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/report/demo", "/contact"],
        disallow: ["/admin", "/admin/", "/api/", "/analyzing"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
