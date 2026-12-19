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

/**
 * "Good enough is fine" accepts a model at most this many points (out of 100) below today's model for the task,
 * and never one below the Strong band. Ten points is a drop a team would notice in testing but can live with;
 * it also means a team on a top model is offered a strong model, not the cheapest one that scrapes in.
 */
export const GOOD_ENOUGH_MAX_DROP = 10;

/**
 * Moving to another provider means a new contract, new SDK and new evals, which no price list shows.
 * When choosing, a model from another provider is treated as costing this share of today's bill more,
 * so it must save clearly more than staying. The cost shown is never changed by this.
 */
export const SWITCH_COST_SHARE = 0.1;

/**
 * Cheapest is not always best value. Among models that meet the bar and cost at most this much more than the
 * cheapest of them, we take the highest-scoring one. Not used for "Cheapest that works", where price decides.
 */
export const QUALITY_STEP_UP_SHARE = 0.15;

/**
 * When fewer than three models meet the bar, the comparison also shows a cheaper model that misses it by at most
 * this many points, marked as below the bar. Gaps this small are within what the sources can tell apart.
 */
export const NEAR_MISS_POINTS = 5;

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
