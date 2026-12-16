// Every assumption the engine makes, in one place, with the reason next to it.

export const TOKENS_PER_MILLION = 1_000_000;

/** We price a 30-day month. Used to estimate how often a cached prompt must be written again. */
export const MINUTES_PER_MONTH = 30 * 24 * 60;

/**
 * Share of requests we assume are easy enough for a small model (greetings, short follow-ups, simple lookups).
 * The RouteLLM study (https://arxiv.org/abs/2406.18665) routed about half of queries to a weaker model
 * while keeping about 95% of GPT-4 quality. A generic router is not tuned to your traffic, so we use 30%.
 */
export const ROUTING_EASY_SHARE = 0.3;

/** Meterline's committed-use discount. The brief says to assume a flat 20% off list price. */
export const METERLINE_DISCOUNT = 0.2;

/** Requests above this size use long-context prices on some models, which v1 does not cover. */
export const MAX_INPUT_TOKENS_PER_REQUEST = 100_000;

/** Above this monthly saving we show Meterline prominently (from the brief). */
export const HIGH_SAVINGS_MONTHLY = 1_000;

/** Below this monthly saving we say honestly that there is little to gain (from the brief). */
export const LOW_SAVINGS_MONTHLY = 50;

/** If you would save less than this share of your bill, we call your setup already efficient. */
export const EFFICIENT_SAVINGS_SHARE = 0.1;
