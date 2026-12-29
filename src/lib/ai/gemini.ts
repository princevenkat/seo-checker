import { GoogleGenAI } from "@google/genai";
import { getGeminiConfig } from "@/lib/env";
import {
  AI_PROMPT_VERSION,
  AI_SYSTEM_INSTRUCTION,
  buildAiAuditInput,
} from "@/lib/ai/prompt";
import {
  AI_RESPONSE_JSON_SCHEMA,
  aiRecommendationResponseSchema,
  type AiRecommendationResponse,
} from "@/lib/ai/schemas";
import type { AuditIssueRow, AuditReportRow } from "@/types/database";

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}

export class GeminiGenerationError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "GeminiGenerationError";
    this.status = status;
  }
}

export interface GeminiClientLike {
  interactions: {
    create(params: Record<string, unknown>): Promise<{
      output_text?: string | null;
      usage?: {
        total_input_tokens?: number;
        total_output_tokens?: number;
      } | null;
    }>;
  };
}

export interface GenerateAiResult {
  parsed: AiRecommendationResponse;
  model: string;
  promptVersion: string;
  promptTokens: number;
  completionTokens: number;
}

export async function generateRecommendationsWithGemini(params: {
  report: AuditReportRow;
  issues: AuditIssueRow[];
  modelOverride?: string;
  promptVersion?: string;
  clientFactory?: (apiKey: string) => GeminiClientLike;
}): Promise<GenerateAiResult> {
  const {
    report,
    issues,
    modelOverride,
    promptVersion = AI_PROMPT_VERSION,
    clientFactory,
  } = params;

  let apiKey: string;
  let defaultModel: string;
  try {
    const cfg = getGeminiConfig();
    apiKey = cfg.apiKey;
    defaultModel = cfg.defaultModel;
  } catch (err) {
    throw new GeminiConfigError(
      err instanceof Error ? err.message : "Missing Gemini API key."
    );
  }

  const model = modelOverride?.trim() || defaultModel;

  if (issues.length === 0) {
    throw new GeminiGenerationError(
      "No verified audit issues exist for this report to analyze.",
      400
    );
  }

  const client: GeminiClientLike = clientFactory
    ? clientFactory(apiKey)
    : (new GoogleGenAI({ apiKey }) as unknown as GeminiClientLike);

  const input = buildAiAuditInput(report, issues);
  const validIssueIds = new Set(issues.map((i) => i.id));

  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interactionPromise = client.interactions.create({
        model,
        input,
        system_instruction: AI_SYSTEM_INSTRUCTION,
        store: false,
        generation_config: {
          temperature: 0.2,
          max_output_tokens: 8192,
          thinking_level: "minimal",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: AI_RESPONSE_JSON_SCHEMA,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new GeminiGenerationError("Gemini request timed out.", 504)),
          45_000
        )
      );

      const response = await Promise.race([interactionPromise, timeoutPromise]);
      const rawText = response.output_text?.trim();
      if (!rawText) {
        throw new GeminiGenerationError(
          "Gemini returned an empty response.",
          502
        );
      }

      const cleanedText = rawText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      let rawJson: unknown;
      try {
        rawJson = JSON.parse(cleanedText);
      } catch {
        throw new GeminiGenerationError(
          "Gemini returned invalid JSON output.",
          502
        );
      }

      const validated = aiRecommendationResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        throw new GeminiGenerationError(
          `Gemini output failed schema validation: ${validated.error.issues[0]?.message || "invalid structure"}`,
          502
        );
      }

      // Grounding guard: reject any recommendation referencing an unknown issue ID
      const invalidRef = validated.data.recommendations.find(
        (rec) => !validIssueIds.has(rec.related_issue_id)
      );
      if (invalidRef) {
        throw new GeminiGenerationError(
          `Gemini referenced an unverified issue ID (${invalidRef.related_issue_id}).`,
          502
        );
      }

      return {
        parsed: validated.data,
        model,
        promptVersion,
        promptTokens: response.usage?.total_input_tokens ?? 0,
        completionTokens: response.usage?.total_output_tokens ?? 0,
      };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes("429") ||
        msg.includes("503") ||
        msg.toLowerCase().includes("quota") ||
        msg.toLowerCase().includes("rate") ||
        msg.toLowerCase().includes("unavailable");

      if (attempt === 0 && isRetryable) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }

      if (err instanceof GeminiGenerationError) {
        throw err;
      }
      if (isRetryable) {
        throw new GeminiGenerationError(
          "Gemini API rate limit or quota exceeded. Please try again shortly.",
          429
        );
      }
      throw new GeminiGenerationError(
        "Gemini recommendation generation failed.",
        502
      );
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new GeminiGenerationError("Gemini recommendation generation failed.", 502);
}
