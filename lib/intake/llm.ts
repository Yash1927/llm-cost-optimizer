// Calls any OpenAI-compatible chat API (OpenAI, Groq, OpenRouter, ...) chosen by environment variables.
// Server only: the key never reaches the browser. Every call has a timeout and a cap on output length.

import { SYSTEM_PROMPT, userPrompt } from "./prompt";

export const LLM_TIMEOUT_MS = 8_000;
export const LLM_MAX_OUTPUT_TOKENS = 4000;
/** The brief's limit is $5 a day. We default lower and never allow more than this, whatever the env says. */
export const HARD_DAILY_CAP_USD = 5;

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Price of the intake model itself, US dollars per 1M tokens, used for the daily spend cap. */
  priceInputPerM: number;
  priceOutputPerM: number;
  dailyCapUsd: number;
}

/** Reads the config, or returns null when the AI helper is switched off (no key set). */
export function llmConfigFromEnv(env: Record<string, string | undefined> = process.env): LlmConfig | null {
  if (!env.LLM_API_KEY || !env.LLM_MODEL) return null;
  const number = (value: string | undefined, fallback: number) => (value && Number.isFinite(Number(value)) ? Number(value) : fallback);
  return {
    baseUrl: (env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, ""),
    apiKey: env.LLM_API_KEY,
    model: env.LLM_MODEL,
    priceInputPerM: number(env.LLM_PRICE_INPUT_PER_M, 1),
    priceOutputPerM: number(env.LLM_PRICE_OUTPUT_PER_M, 5),
    dailyCapUsd: Math.min(number(env.LLM_DAILY_CAP_USD, 2), HARD_DAILY_CAP_USD),
  };
}

export type IntakeErrorCode = "timeout" | "upstream" | "invalid_json";

export class IntakeError extends Error {
  constructor(readonly code: IntakeErrorCode, message: string) {
    super(message);
  }
}

export interface LlmReply {
  data: unknown;
  inputTokens: number;
  outputTokens: number;
}

/** The most a single call can cost, before we know the real token counts. Characters / 3 overestimates tokens. */
export function worstCaseCostUsd(config: LlmConfig, description: string): number {
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + description.length) / 3);
  return (inputTokens * config.priceInputPerM + LLM_MAX_OUTPUT_TOKENS * config.priceOutputPerM) / 1_000_000;
}

export function costUsd(config: LlmConfig, inputTokens: number, outputTokens: number): number {
  return (inputTokens * config.priceInputPerM + outputTokens * config.priceOutputPerM) / 1_000_000;
}

export async function callIntakeModel(config: LlmConfig, description: string, fetchImpl: typeof fetch = fetch): Promise<LlmReply> {
  let response: Response;
  try {
    response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        // Newer OpenAI models reject temperature and max_tokens; max_completion_tokens works on OpenAI and Groq.
        max_completion_tokens: LLM_MAX_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt(description) },
        ],
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new IntakeError(timedOut ? "timeout" : "upstream", timedOut ? "The AI took too long to answer." : "Could not reach the AI provider.");
  }

  if (!response.ok) throw new IntakeError("upstream", `The AI provider answered with status ${response.status}.`);

  const body = (await response.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  } | null;
  const content = body?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new IntakeError("invalid_json", "The AI answer had no content.");

  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    throw new IntakeError("invalid_json", "The AI answer was not valid JSON.");
  }

  return {
    data,
    inputTokens: body?.usage?.prompt_tokens ?? Math.ceil((SYSTEM_PROMPT.length + description.length) / 3),
    outputTokens: body?.usage?.completion_tokens ?? LLM_MAX_OUTPUT_TOKENS,
  };
}
