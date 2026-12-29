import { z } from "zod";

export const AI_PRIORITY_LEVELS = ["Critical", "High", "Medium", "Low"] as const;

export const AI_EFFORT_LEVELS = [
  "Quick fix",
  "1–3 hours",
  "Half day",
  "1–2 days",
  "Requires further assessment",
] as const;

export const AI_COMPLEXITY_LEVELS = ["Low", "Medium", "High"] as const;

export const AI_ROADMAP_PHASES = [
  "immediate",
  "this_week",
  "long_term",
] as const;

export const aiRecommendationItemSchema = z.object({
  recommendation_id: z.string().trim().min(1).max(80),
  related_issue_id: z.string().uuid(),
  category: z.enum(["performance", "seo", "mobile", "security", "ux"]),
  priority: z.enum(AI_PRIORITY_LEVELS),
  title: z.string().trim().min(3).max(200),
  short_explanation: z.string().trim().min(10).max(600),
  why_it_matters: z.string().trim().min(10).max(600),
  recommended_action: z.string().trim().min(10).max(600),
  implementation_steps: z.array(z.string().trim().min(3).max(300)).min(1).max(6),
  expected_benefit: z.string().trim().min(5).max(400),
  estimated_effort: z.enum(AI_EFFORT_LEVELS),
  technical_complexity: z.enum(AI_COMPLEXITY_LEVELS),
  requires_developer: z.boolean(),
  business_impact: z.string().trim().min(10).max(600),
  roadmap_phase: z.enum(AI_ROADMAP_PHASES),
});

export const aiRecommendationResponseSchema = z.object({
  summary_headline: z.string().trim().min(5).max(240),
  summary_overview: z.string().trim().min(15).max(1000),
  recommendations: z.array(aiRecommendationItemSchema).min(1).max(15),
});

export type AiRecommendationItem = z.infer<typeof aiRecommendationItemSchema>;
export type AiRecommendationResponse = z.infer<
  typeof aiRecommendationResponseSchema
>;

export const AI_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    summary_headline: { type: "string" },
    summary_overview: { type: "string" },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          recommendation_id: { type: "string" },
          related_issue_id: { type: "string" },
          category: {
            type: "string",
            enum: ["performance", "seo", "mobile", "security", "ux"],
          },
          priority: {
            type: "string",
            enum: ["Critical", "High", "Medium", "Low"],
          },
          title: { type: "string" },
          short_explanation: { type: "string" },
          why_it_matters: { type: "string" },
          recommended_action: { type: "string" },
          implementation_steps: {
            type: "array",
            items: { type: "string" },
          },
          expected_benefit: { type: "string" },
          estimated_effort: {
            type: "string",
            enum: [
              "Quick fix",
              "1–3 hours",
              "Half day",
              "1–2 days",
              "Requires further assessment",
            ],
          },
          technical_complexity: {
            type: "string",
            enum: ["Low", "Medium", "High"],
          },
          requires_developer: { type: "boolean" },
          business_impact: { type: "string" },
          roadmap_phase: {
            type: "string",
            enum: ["immediate", "this_week", "long_term"],
          },
        },
        required: [
          "recommendation_id",
          "related_issue_id",
          "category",
          "priority",
          "title",
          "short_explanation",
          "why_it_matters",
          "recommended_action",
          "implementation_steps",
          "expected_benefit",
          "estimated_effort",
          "technical_complexity",
          "requires_developer",
          "business_impact",
          "roadmap_phase",
        ],
      },
    },
  },
  required: ["summary_headline", "summary_overview", "recommendations"],
};
