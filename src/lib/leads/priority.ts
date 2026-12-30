import type { LeadPriorityLabel } from "@/types/database";

export interface LeadPriorityInput {
  requestedService: string;
  requestedCallback: boolean;
  selectedIssuesCount: number;
  businessName: string;
  email: string;
  whatsappNumber: string;
}

export interface LeadPriorityResult {
  score: number;
  label: LeadPriorityLabel;
  reason: string;
}

export function computeLeadPriority(
  input: LeadPriorityInput
): LeadPriorityResult {
  let score = 0;
  const reasons: string[] = [];

  if (input.requestedService && input.requestedService !== "Other") {
    score += 25;
    reasons.push(`Explicit service (${input.requestedService})`);
  } else {
    score += 10;
    reasons.push("General enquiry");
  }

  if (input.requestedCallback) {
    score += 25;
    reasons.push("Callback requested");
  }

  const issuePts = Math.min(30, Math.max(0, input.selectedIssuesCount) * 10);
  if (issuePts > 0) {
    score += issuePts;
    reasons.push(`${input.selectedIssuesCount} audit issue(s) selected`);
  }

  if (input.businessName.trim().length >= 2) {
    score += 10;
    reasons.push("Business name provided");
  }

  if (input.email.includes("@") && input.whatsappNumber.trim().length >= 7) {
    score += 10;
    reasons.push("Complete email + phone/WhatsApp");
  }

  const clamped = Math.max(0, Math.min(100, score));
  const label: LeadPriorityLabel =
    clamped >= 65 ? "High" : clamped >= 35 ? "Medium" : "Low";

  return {
    score: clamped,
    label,
    reason: reasons.join(" • "),
  };
}
