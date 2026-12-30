export interface WhatsAppEnquiryParams {
  whatsappNumber?: string | null;
  websiteUrl?: string;
  reportId?: string | null;
  importantIssues?: string[];
  requestedService?: string;
}

export function buildWhatsAppEnquiryUrl(
  params: WhatsAppEnquiryParams
): { href: string; isDirectWhatsApp: boolean } {
  const digits = (params.whatsappNumber ?? "").replace(/[^\d]/g, "");

  if (!digits) {
    const query = new URLSearchParams({ channel: "whatsapp" });
    if (params.websiteUrl) query.set("url", params.websiteUrl);
    if (params.reportId) query.set("auditId", params.reportId);
    if (params.requestedService) query.set("service", params.requestedService);
    return {
      href: `/contact?${query.toString()}`,
      isDirectWhatsApp: false,
    };
  }

  const lines = ["Hi! I would like professional help with my website."];
  if (params.websiteUrl) lines.push(`Website: ${params.websiteUrl}`);
  if (params.reportId) lines.push(`Audit Ref: ${params.reportId}`);
  if (params.requestedService) {
    lines.push(`Service: ${params.requestedService}`);
  }
  if (params.importantIssues && params.importantIssues.length > 0) {
    lines.push(
      `Key Issues: ${params.importantIssues.slice(0, 3).join("; ")}`
    );
  }

  return {
    href: `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`,
    isDirectWhatsApp: true,
  };
}
