import type { QualityRequirement, QualityTier, TaskType } from "../catalog/tasks";

/** One job a team runs on an LLM, e.g. "support chat on GPT-6.3 Astra". */
export interface WorkloadLine {
  id: string;
  /** Optional name the user gives the line, e.g. "Support bot". */
  label?: string;
  modelId: string;
  requestsPerMonth: number;
  /** Average tokens sent per request. */
  inputTokens: number;
  /** Average tokens returned per request. */
  outputTokens: number;
  task: TaskType;
  quality: QualityRequirement;
  /** Share of input tokens that repeat on every request (system prompt, shared context), 0 to 1. */
  prefixShare: number;
  /** Share of requests that can wait up to 24 hours, 0 to 1. */
  waitShare: number;
  /**
   * The team already uses prompt caching. Today's bill then includes the cache discount, every later step
   * is compared with caching on, and no caching saving is counted (it is already being made).
   */
  alreadyCaching: boolean;
  /** Only suggest models from the provider the line uses today. */
  keepProvider: boolean;
  /** Allow sending easy requests to a small model. */
  allowRouting: boolean;
}

/** The four savings moves a team can make themselves, in the order the engine applies them. */
export const LEVERS = ["model", "routing", "caching", "wait"] as const;
export type Lever = (typeof LEVERS)[number];

/** A slice of a line's traffic that runs on one model. Routing splits a line into two slices. */
export interface Slice {
  modelId: string;
  requests: number;
}

/** Monthly cost after each step. Each step only sees what the step before it left. */
export interface CostSteps {
  current: number;
  afterModel: number;
  afterRouting: number;
  afterCaching: number;
  afterWait: number;
  /** afterWait with Meterline's committed discount on top. */
  withMeterline: number;
}

/**
 * Why an option is in the top 3: the pick, the best-rated option that still costs less than today,
 * the best option that keeps today's provider, the cheapest option, another model that meets the bar,
 * today's model with the cheaper settings, or a cheaper model that falls just short of the bar (shown, never picked).
 */
export const OPTION_ROLES = ["best-value", "highest-rated", "same-provider", "lowest-cost", "also-qualifies", "today", "near-miss"] as const;
export type OptionRole = (typeof OPTION_ROLES)[number];

export interface ModelOption {
  modelId: string;
  role: OptionRole;
  /** Null when the model is not rated for this task (only ever the user's current model). */
  tier: QualityTier | null;
  /** The model's evidence-based score for this task, 0-100, or null when not rated. */
  score: number | null;
  /** False only for today's model when it falls short of the line's own quality bar. */
  meetsBar: boolean;
  isCurrent: boolean;
  isRecommended: boolean;
  /** Monthly cost on this model with routing, caching and waiting applied. */
  monthlyCost: number;
  tradeOff: string;
}

export interface LineResult {
  line: WorkloadLine;
  chosenModelId: string;
  /** Present when routing applies: the cheaper model that takes the easy requests. */
  routedModelId?: string;
  /** The lowest task score a model needed to be considered for this line (see minimumScore). */
  minimumScore: number;
  steps: CostSteps;
  savings: Record<Lever, number>;
  meterlineSaving: number;
  reason: string;
  options: ModelOption[];
}

export type Verdict = "high" | "normal" | "low";

export interface WorkloadResult {
  lines: LineResult[];
  totals: CostSteps;
  savings: Record<Lever, number>;
  monthlySaving: number;
  annualSaving: number;
  meterlineSaving: number;
  verdict: Verdict;
  pricesAsOf: string;
}
