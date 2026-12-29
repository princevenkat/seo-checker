import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid Supabase URL."),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(
      1,
      "NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required."
    ),
});

const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY is required."),
});

export function getPublicEnv() {
  const anonOrPublishable =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonOrPublishable,
  });

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid public Supabase environment variables: ${parsed.error.issues
        .map((i) => i.path.join("."))
        .join(", ")}`
    );
  }

  return parsed.data;
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called in client-side code.");
  }

  const anonOrPublishable =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serviceOrSecret =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonOrPublishable,
    SUPABASE_SERVICE_ROLE_KEY: serviceOrSecret,
  });

  if (!parsed.success) {
    throw new Error(
      `Missing or invalid server Supabase environment variables: ${parsed.error.issues
        .map((i) => i.path.join("."))
        .join(", ")}`
    );
  }

  return parsed.data;
}

export function getPageSpeedApiKey(): string {
  if (typeof window !== "undefined") {
    throw new Error(
      "getPageSpeedApiKey() must never be called in client-side code."
    );
  }

  const key =
    process.env.PAGESPEED_API_KEY?.trim() ||
    process.env.GOOGLE_PAGESPEED_API_KEY?.trim();

  if (!key) {
    throw new Error(
      "PageSpeed Insights API key is not configured. Set PAGESPEED_API_KEY or GOOGLE_PAGESPEED_API_KEY on the server."
    );
  }

  return key;
}

export function getGeminiConfig(): { apiKey: string; defaultModel: string } {
  if (typeof window !== "undefined") {
    throw new Error(
      "getGeminiConfig() must never be called in client-side code."
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Gemini API key is not configured. Set GEMINI_API_KEY on the server."
    );
  }

  const defaultModel = process.env.GEMINI_MODEL?.trim() || "gemini-helium";
  return { apiKey, defaultModel };
}
