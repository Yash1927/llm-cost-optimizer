// Public benchmark numbers we use to decide which model is good enough for which task.
// Every value is copied from the page in `url` on the date in BENCHMARKS_CHECKED_ON.

export const BENCHMARKS_CHECKED_ON = "2026-12-16";

export const AA_INDEX = {
  name: "Artificial Analysis Intelligence Index v5.0.2",
  url: "https://artificialanalysis.ai/leaderboards/models",
  method: "https://artificialanalysis.ai/methodology/intelligence-benchmarking",
  about: "A 0-100 score combining nine hard evaluations, including agentic coding (Terminal-Bench 4.1, FrontierCode-AA 2.0) and knowledge work.",
} as const;

export const LMARENA = {
  name: "LMArena text leaderboard (overall)",
  url: "https://arena.ai/leaderboard/text",
  about: "An Elo score from millions of blind human votes on chat answers. Page dated 15 December 2026.",
} as const;

/** Intelligence Index score per model id, with the exact variant name the page shows. Missing = not scored. */
export const AA_SCORES: Record<string, { score: number; variant: string }> = {
  "openai/gpt-6.3-astra": { score: 64, variant: "GPT-6.3 Astra Max" },
  "openai/gpt-6.2-sol": { score: 57, variant: "GPT-6.2 Sol Max" },
  "openai/gpt-6.1-terra": { score: 51, variant: "GPT-6.1 Terra Max" },
  "openai/gpt-6-luna": { score: 28, variant: "GPT-6 Luna Max" },
  "anthropic/claude-fable-5.2": { score: 65, variant: "Claude Fable 5.2 Max" },
  "anthropic/claude-opus-5.5": { score: 59, variant: "Claude Opus 5.5 Max" },
  "anthropic/claude-sonnet-5.5": { score: 55, variant: "Claude Sonnet 5.5 Max" },
  "anthropic/claude-haiku-5.5": { score: 37, variant: "Claude Haiku 5.5 Max" },
  "google/gemini-4-carbon": { score: 60, variant: "Gemini 4 Carbon High" },
  "google/gemini-4-hydrogen": { score: 54, variant: "Gemini 4 Hydrogen Xhigh" },
  "google/gemini-3.5-flash-lite": { score: 12, variant: "Gemini 3.5 Flash-Lite" },
  "mistral/mistral-large-4": { score: 26, variant: "Mistral Large 4 High" },
  "mistral/mistral-small-4": { score: 4, variant: "Mistral Small 4 Reasoning" },
  "deepseek/deepseek-v4-pro": { score: 23, variant: "DeepSeek V4 Pro 0813 Max" },
  "deepseek/deepseek-flash": { score: 41, variant: "DeepSeek V4.1 Flash 1214 Max" },
  "groq/gpt-oss-120b": { score: 4, variant: "gpt-oss-120b High" },
};

/** LMArena text scores for the models that appear on the page with a score. */
export const ARENA_SCORES: Record<string, { score: number; variant: string }> = {
  "openai/gpt-6.3-astra": { score: 1549, variant: "GPT-6.3 Astra (Max)" },
  "google/gemini-4-carbon": { score: 1528, variant: "Gemini 4 Carbon (High)" },
  "anthropic/claude-fable-5.2": { score: 1507, variant: "Claude Fable 5.2 (Max)" },
  "anthropic/claude-opus-5.5": { score: 1504, variant: "Claude Opus 5.5 (High)" },
  "google/gemini-3.8-flash": { score: 1496, variant: "Gemini 3.8 Flash (High)" },
  "google/gemini-4-hydrogen": { score: 1495, variant: "Gemini 4 Hydrogen (xHigh)" },
  "deepseek/deepseek-v4-pro": { score: 1458, variant: "DeepSeek-V4-Pro" },
};
