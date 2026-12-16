// The price list. Copied by hand from each provider's official pricing page.
// PRICING_SOURCES.md is generated from this file (npm run gen:docs), so the two never disagree.
// Prices are US dollars per 1 million tokens, standard tier, prompts up to 100,000 tokens.

import type { ModelEntry, Source } from "./types";

export const CATALOG_VERSION = "2026-12-16";

const checked = (url: string): Source => ({ url, checkedOn: CATALOG_VERSION });

const OPENAI = {
  prices: checked("https://developers.openai.com/api/docs/pricing"),
  cache: checked("https://developers.openai.com/api/docs/guides/prompt-caching"),
  wait: checked("https://developers.openai.com/api/docs/guides/batch"),
};
const OPENAI_NOTES = [
  "Cache rules are those the caching guide gives for \"GPT-5.6 and later\": 1,024-token minimum, writes at 1.25x input for the default 30-minute lifetime.",
  "The Batch table lists a cached-input price for this model, so cache discounts also apply to batch requests.",
];

const ANTHROPIC = {
  prices: checked("https://platform.claude.com/docs/en/about-claude/pricing"),
  cache: checked("https://platform.claude.com/docs/en/build-with-claude/prompt-caching"),
  wait: checked("https://platform.claude.com/docs/en/build-with-claude/batch-processing"),
};
const ANTHROPIC_NOTES = [
  "Cache write is the 5-minute price (1.25x input). The pricing FAQ says: \"Batch API and prompt caching discounts can be combined.\"",
];

const GOOGLE = {
  prices: checked("https://aistudio.google.com/docs/pricing"),
  cache: checked("https://aistudio.google.com/docs/caching"),
  wait: checked("https://aistudio.google.com/docs/batch-api"),
};
const GOOGLE_NOTES = [
  "Implicit caching is automatic with no write surcharge today. Google gives a best-effort lifetime of up to 24 hours; we assume 60 minutes to stay conservative.",
  "Google does not say whether batch and cache discounts combine, so we apply only the larger one.",
];

const MISTRAL = {
  prices: checked("https://docs.mistral.ai/inference/pricing"),
  cache: checked("https://docs.mistral.ai/inference/conversations/advanced/prompt-caching"),
  wait: checked("https://docs.mistral.ai/capabilities/batch/"),
};
const MISTRAL_NOTES = [
  "Cached tokens cost 10% of input (caching page). Cache blocks are 64 tokens. No cache lifetime is stated, so we assume 5 minutes.",
  "Mistral does not say whether batch and cache discounts combine, so we apply only the larger one.",
];

const DEEPSEEK = {
  prices: checked("https://api-docs.deepseek.com/quick_start/pricing"),
  cache: checked("https://api-docs.deepseek.com/guides/kv_cache"),
  wait: checked("https://api-docs.deepseek.com/quick_start/pricing"),
};
const DEEPSEEK_NOTES = [
  "Peak hours are 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday (35 of 168 hours). Off-peak rates are half of peak.",
  "Prices shown are peak. Today's cost assumes traffic is spread evenly over the week; requests that can wait are moved off-peak.",
  "DeepSeek has no batch API. Caching is automatic with no minimum size stated; we assume a 60-minute lifetime.",
];

const GROQ = {
  prices: checked("https://console.groq.com/docs/models"),
  cache: checked("https://console.groq.com/docs/prompt-caching"),
  wait: checked("https://console.groq.com/docs/batch"),
};
const GROQ_NOTES = [
  "Cached input tokens get a 50% discount and expire after 2 hours without use. No minimum length is stated verbatim, so we assume 1,024 tokens.",
  "Groq's batch page says the batch discount \"does not stack with prompt caching discounts\".",
  "Llama 3.3 70B and Llama 3.1 8B are listed as \"Contact Sales\" with no public price, so they are not in this list.",
];

const DEEPSEEK_PEAK = { peakShareOfWeek: 35 / 168, offPeakFactor: 0.5 };

export const MODELS: readonly ModelEntry[] = [
  // ── OpenAI ──
  {
    id: "openai/gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", apiModel: "gpt-6.3-astra", lineup: "flagship",
    prices: { input: 8, output: 40 },
    cache: { read: 0.4, write: 10, minTokens: 1024, ttlMinutes: 30 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: OPENAI, notes: OPENAI_NOTES,
  },
  {
    id: "openai/gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", apiModel: "gpt-6.2-sol", lineup: "mid",
    prices: { input: 2, output: 10 },
    cache: { read: 0.1, write: 2.5, minTokens: 1024, ttlMinutes: 30 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: OPENAI, notes: OPENAI_NOTES,
  },
  {
    id: "openai/gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", apiModel: "gpt-6.1-terra", lineup: "mid",
    prices: { input: 1, output: 5 },
    cache: { read: 0.05, write: 1.25, minTokens: 1024, ttlMinutes: 30 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: OPENAI, notes: OPENAI_NOTES,
  },
  {
    id: "openai/gpt-6-luna", provider: "openai", name: "GPT-6 Luna", apiModel: "gpt-6-luna", lineup: "small",
    prices: { input: 0.1, output: 0.5 },
    cache: { read: 0.01, write: 0.125, minTokens: 1024, ttlMinutes: 30 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: OPENAI, notes: OPENAI_NOTES,
  },

  // ── Anthropic ──
  {
    id: "anthropic/claude-fable-5.2", provider: "anthropic", name: "Claude Fable 5.2", apiModel: "claude-fable-5-2", lineup: "flagship",
    prices: { input: 8, output: 40 },
    cache: { read: 0.2, write: 10, minTokens: 512, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: ANTHROPIC, notes: ANTHROPIC_NOTES,
  },
  {
    id: "anthropic/claude-opus-5.5", provider: "anthropic", name: "Claude Opus 5.5", apiModel: "claude-opus-5-5", lineup: "mid",
    prices: { input: 4, output: 20 },
    cache: { read: 0.2, write: 5, minTokens: 512, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: ANTHROPIC, notes: ANTHROPIC_NOTES,
  },
  {
    id: "anthropic/claude-sonnet-5.5", provider: "anthropic", name: "Claude Sonnet 5.5", apiModel: "claude-sonnet-5-5", lineup: "mid",
    prices: { input: 2, output: 10 },
    cache: { read: 0.1, write: 2.5, minTokens: 512, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: ANTHROPIC, notes: ANTHROPIC_NOTES,
  },
  {
    id: "anthropic/claude-haiku-5.5", provider: "anthropic", name: "Claude Haiku 5.5", apiModel: "claude-haiku-5-5", lineup: "small",
    prices: { input: 0.1, output: 0.5 },
    cache: { read: 0.01, write: 0.125, minTokens: 512, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: true },
    sources: ANTHROPIC,
    notes: [...ANTHROPIC_NOTES, "These are the prices for prompts up to 100,000 tokens. Longer prompts cost more."],
  },

  // ── Google ──
  {
    id: "google/gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", apiModel: "gemini-4-carbon", lineup: "flagship",
    prices: { input: 4, output: 20 },
    cache: { read: 0.2, write: 4, minTokens: 4096, ttlMinutes: 60 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    schedule: [{ effectiveFrom: "2027-01-12", cache: { write: 5 }, note: "Gemini 4 cache writes start costing 1.25x input on 12 January 2027." }],
    sources: GOOGLE, notes: GOOGLE_NOTES,
  },
  {
    id: "google/gemini-4-hydrogen", provider: "google", name: "Gemini 4 Hydrogen", apiModel: "gemini-4-hydrogen", lineup: "mid",
    prices: { input: 1.5, output: 7.5 },
    cache: { read: 0.075, write: 1.5, minTokens: 4096, ttlMinutes: 60 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    schedule: [{ effectiveFrom: "2027-01-12", cache: { write: 1.875 }, note: "Gemini 4 cache writes start costing 1.25x input on 12 January 2027." }],
    sources: GOOGLE, notes: GOOGLE_NOTES,
  },
  {
    id: "google/gemini-3.8-flash", provider: "google", name: "Gemini 3.8 Flash", apiModel: "gemini-3.8-flash", lineup: "mid",
    prices: { input: 0.75, output: 3.75 },
    cache: { read: 0.075, write: 0.75, minTokens: 4096, ttlMinutes: 60 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    schedule: [{
      effectiveFrom: "2027-01-01",
      prices: { input: 1.5, output: 7.5 },
      cache: { read: 0.15, write: 1.5 },
      note: "Google lists these prices \"through December 31, 2026\". From 1 January 2027 they double.",
    }],
    sources: GOOGLE, notes: GOOGLE_NOTES,
  },
  {
    id: "google/gemini-3.5-flash-lite", provider: "google", name: "Gemini 3.5 Flash-Lite", apiModel: "gemini-3.5-flash-lite", lineup: "small",
    prices: { input: 0.3, output: 2.5 },
    cache: { read: 0.03, write: 0.3, minTokens: 4096, ttlMinutes: 60 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    sources: GOOGLE,
    notes: [...GOOGLE_NOTES, "Flash-Lite is not in the caching table. We use the 4,096-token minimum the page gives for \"Gemini 4 and Gemini 3 models\"."],
  },

  // ── Mistral ──
  {
    id: "mistral/mistral-large-4", provider: "mistral", name: "Mistral Large 4", apiModel: "mistral-large-latest", lineup: "flagship",
    prices: { input: 0.7, output: 2.1 },
    cache: { read: 0.07, write: 0.7, minTokens: 64, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    sources: MISTRAL,
    notes: [...MISTRAL_NOTES, "The pricing page FAQ quotes $0.5 / $1.5 for \"Mistral Large\"; we use the pricing table's $0.7 / $2.1 for Mistral Large 4."],
  },
  {
    id: "mistral/mistral-small-4", provider: "mistral", name: "Mistral Small 4", apiModel: "mistral-small-latest", lineup: "mid",
    prices: { input: 0.15, output: 0.6 },
    cache: { read: 0.015, write: 0.15, minTokens: 64, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    sources: MISTRAL, notes: MISTRAL_NOTES,
  },
  {
    id: "mistral/ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", apiModel: "ministral-3b-latest", lineup: "small",
    prices: { input: 0.1, output: 0.1 },
    cache: { read: 0.01, write: 0.1, minTokens: 64, ttlMinutes: 5 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    sources: MISTRAL, notes: MISTRAL_NOTES,
  },

  // ── DeepSeek ── (only two models on the official page)
  {
    id: "deepseek/deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", apiModel: "deepseek-v4-pro", lineup: "flagship",
    prices: { input: 1.32, output: 3.96 },
    cache: { read: 0.044, write: 1.32, minTokens: 0, ttlMinutes: 60 },
    wait: { kind: "off-peak", discount: 0.5, stacksWithCache: true },
    peak: DEEPSEEK_PEAK,
    sources: DEEPSEEK, notes: DEEPSEEK_NOTES,
  },
  {
    id: "deepseek/deepseek-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", apiModel: "deepseek-flash", lineup: "small",
    prices: { input: 0.3, output: 1.2 },
    cache: { read: 0.006, write: 0.3, minTokens: 0, ttlMinutes: 60 },
    wait: { kind: "off-peak", discount: 0.5, stacksWithCache: true },
    peak: DEEPSEEK_PEAK,
    sources: DEEPSEEK, notes: DEEPSEEK_NOTES,
  },

  // ── Groq (open-weight models) ── (only two text models have a public price)
  {
    id: "groq/gpt-oss-120b", provider: "groq", name: "gpt-oss-120b (Groq)", apiModel: "openai/gpt-oss-120b", lineup: "flagship",
    prices: { input: 0.33, output: 0.71 },
    cache: { read: 0.165, write: 0.33, minTokens: 1024, ttlMinutes: 120 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    sources: GROQ, notes: GROQ_NOTES,
  },
  {
    id: "groq/gpt-oss-20b", provider: "groq", name: "gpt-oss-20b (Groq)", apiModel: "openai/gpt-oss-20b", lineup: "small",
    prices: { input: 0.17, output: 0.36 },
    cache: { read: 0.085, write: 0.17, minTokens: 1024, ttlMinutes: 120 },
    wait: { kind: "batch", discount: 0.5, stacksWithCache: false },
    sources: GROQ, notes: GROQ_NOTES,
  },
];

export const PROVIDER_NAMES: Record<ModelEntry["provider"], string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq",
};

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelEntry {
  const model = BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}
