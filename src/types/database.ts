export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal Sent"
  | "Won"
  | "Lost";

export type PreferredContactMethod =
  | "Email"
  | "WhatsApp"
  | "Phone Call"
  | "Any";

export type LeadPriorityLabel = "High" | "Medium" | "Low";

export interface SelectedLeadIssue {
  id: string;
  title: string;
  severity: string;
  category: string;
}

export interface LeadContactEvent {
  at: string;
  by: string;
  type: "status_change" | "note" | "call" | "email" | "whatsapp";
  note: string;
}

export type IssueSeverity = "critical" | "high" | "medium" | "low";
export type AuditCategory =
  | "performance"
  | "seo"
  | "mobile"
  | "security"
  | "ux";

export interface AdminUserRow {
  id: string;
  auth_user_id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "super_admin";
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WebsiteRow {
  id: string;
  normalized_domain: string;
  canonical_url: string;
  first_scanned_at: string;
  last_scanned_at: string;
  total_scans: number;
  created_at: string;
  updated_at: string;
}

export interface AuditReportRow {
  id: string;
  website_id: string;
  target_url: string;
  final_url: string | null;
  http_status: number | null;
  scan_status: "pending" | "running" | "completed" | "failed";
  error_message: string | null;
  overall_score: number | null;
  performance_score: number | null;
  seo_score: number | null;
  mobile_score: number | null;
  security_score: number | null;
  ux_score: number | null;
  telemetry: Record<string, unknown>;
  scan_duration_ms: number | null;
  created_at: string;
  completed_at: string | null;
}

export interface AuditIssueRow {
  id: string;
  audit_report_id: string;
  rule_id: string;
  category: AuditCategory;
  severity: IssueSeverity;
  title: string;
  description: string;
  evidence: Record<string, unknown>;
  priority_rank: number;
  is_top_issue: boolean;
  created_at: string;
}

export interface AiRecommendationRow {
  id: string;
  audit_report_id: string;
  audit_issue_id: string | null;
  model: string;
  summary_headline: string | null;
  explanation: string;
  business_impact: string;
  recommended_fix: string;
  priority_order: number;
  prompt_tokens: number;
  completion_tokens: number;
  category: AuditCategory | null;
  priority: "Critical" | "High" | "Medium" | "Low" | null;
  title: string | null;
  why_it_matters: string | null;
  implementation_steps: string[];
  expected_benefit: string | null;
  estimated_effort: string | null;
  technical_complexity: string | null;
  requires_developer: boolean;
  roadmap_phase: "immediate" | "this_week" | "long_term" | null;
  prompt_version: string;
  generation_status: "completed" | "failed" | "skipped";
  error_message: string | null;
  created_at: string;
}

export interface LeadRow {
  id: string;
  audit_report_id: string | null;
  customer_name: string;
  business_name: string;
  website_url: string;
  email: string;
  whatsapp_number: string;
  requested_service: string;
  message: string;
  lead_status: LeadStatus;
  admin_notes: string | null;
  preferred_contact_method: PreferredContactMethod;
  requested_callback: boolean;
  selected_issues: SelectedLeadIssue[];
  lead_source: string;
  priority_score: number;
  priority_label: LeadPriorityLabel;
  priority_reason: string | null;
  next_follow_up_at: string | null;
  contact_history: LeadContactEvent[];
  notification_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScanUsageRow {
  id: string;
  audit_report_id: string | null;
  ip_hash: string;
  normalized_domain: string;
  ai_used: boolean;
  status: "success" | "blocked" | "rate_limited" | "failed";
  created_at: string;
}

export interface SiteSettingsRow {
  id: number;
  public_scanner_enabled: boolean;
  ai_recommendations_enabled: boolean;
  daily_scan_limit: number;
  whatsapp_number: string;
  company_email: string;
  gemini_model: string;
  daily_ai_limit: number;
  ai_prompt_version: string;
  updated_by: string | null;
  updated_at: string;
}
