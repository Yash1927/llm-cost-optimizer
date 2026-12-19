// How good each model is at each kind of work, from task-specific tests and blind human votes.
//
// 1. Each source is turned into a 0-100 score against the best model in our list:
//    - pass rates: share of the best result (a model with half the best pass rate scores 50);
//    - Elo ratings: twice the chance of beating the best model (the best scores 100, a model 190 points behind scores 50).
// 2. A task's score is the weighted average of the sources that fit that task (TASK_WEIGHTS).
//    A model is only rated when sources carrying at least MIN_COVERAGE of the weight have a result for it.
// 3. Tiers are bands below the best score for the task, so they move when better models arrive.
// MODEL_TIERS.md is generated from this file.

import { EVIDENCE, SOURCES, type SourceId } from "./benchmarks";
import { MODELS } from "./models";
import { TASK_TYPES, type QualityTier, type TaskType } from "./tasks";

/**
 * Which evidence counts for which task, and how much. Every task mixes tests (what the model can do)
 * with blind human votes (what people prefer), except agentic work, which has no vote-based board for these models.
 */
export const TASK_WEIGHTS: Record<TaskType, Partial<Record<SourceId, number>>> = {
  // Real repository changes, terminal tasks, and what developers pick in blind coding votes.
  code: { frontierCode: 0.4, terminalBench: 0.3, arenaCoding: 0.3 },
  // Tool calls across many steps: terminal work, business API workflows and long knowledge-work projects.
  agentic: { terminalBench: 0.35, automationBench: 0.35, briefcase: 0.3 },
  // Conversations: what people prefer over several turns first, then knowing facts and not making them up.
  chat: { arenaMultiTurn: 0.6, omniAccuracy: 0.2, nonHallucination: 0.2 },
  // Long input in, faithful short output: votes on long prompts, long-record synthesis, long PDFs, no made-up facts.
  summarisation: { arenaLongerQuery: 0.35, mlcr: 0.25, gdpPdf: 0.25, nonHallucination: 0.15 },
  // Answering from your own documents: questions over long PDFs, long-prompt votes, long records, honesty.
  rag: { gdpPdf: 0.35, arenaLongerQuery: 0.3, mlcr: 0.2, nonHallucination: 0.15 },
  // Labels and fields: following the format exactly, pulling the right facts out of documents, not inventing values.
  classification: { arenaInstructions: 0.45, gdpPdf: 0.35, nonHallucination: 0.2 },
};

/** A model needs results covering at least this share of a task's weight to be rated for it. */
export const MIN_COVERAGE = 0.6;

/**
 * Tier bands, in points below the best score for the task. Five points is about what the sources themselves
 * cannot separate; fifteen is a drop a team would notice; thirty-five still finishes most of the work.
 */
export const TIER_GAPS: Record<QualityTier, number> = { frontier: 5, strong: 15, basic: 35 };

const SOURCE_IDS = Object.keys(SOURCES) as SourceId[];

const bestValue = new Map<SourceId, number>();
for (const id of SOURCE_IDS) {
  const values = MODELS.map((m) => EVIDENCE[m.id]?.values[id]).filter((v): v is number => v !== undefined);
  if (values.length > 0) bestValue.set(id, Math.max(...values));
}

/** The best result any model in our list has on a source. */
export const bestOnSource = (source: SourceId): number | undefined => bestValue.get(source);

/** One source's result for a model on the 0-100 scale, or undefined when the source has no result. */
export function sourceScore(modelId: string, source: SourceId): number | undefined {
  const value = EVIDENCE[modelId]?.values[source];
  const best = bestValue.get(source);
  if (value === undefined || best === undefined) return undefined;
  if (SOURCES[source].scale === "elo") return 200 / (1 + Math.pow(10, (best - value) / 400));
  return best > 0 ? (value / best) * 100 : 0;
}

export interface TaskScore {
  /** 0-100, rounded to one decimal so the docs and the engine use the same number. */
  score: number;
  /** Share of the task's weight that had a result for this model, 0 to 1. */
  coverage: number;
  parts: { source: SourceId; weight: number; score: number }[];
  missing: SourceId[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function computeScore(modelId: string, task: TaskType): TaskScore | null {
  const parts: TaskScore["parts"] = [];
  const missing: SourceId[] = [];
  for (const [source, weight] of Object.entries(TASK_WEIGHTS[task]) as [SourceId, number][]) {
    const score = sourceScore(modelId, source);
    if (score === undefined) missing.push(source);
    else parts.push({ source, weight, score });
  }
  const coverage = parts.reduce((total, p) => total + p.weight, 0);
  if (coverage < MIN_COVERAGE - 1e-9) return null;
  const score = parts.reduce((total, p) => total + p.weight * p.score, 0) / coverage;
  return { score: round1(score), coverage: Math.round(coverage * 100) / 100, parts, missing };
}

const SCORES = new Map<string, TaskScore | null>();
for (const model of MODELS) for (const task of TASK_TYPES) SCORES.set(`${model.id}|${task}`, computeScore(model.id, task));

const BEST = new Map<TaskType, number>(TASK_TYPES.map((task) => [task, Math.max(...MODELS.map((m) => SCORES.get(`${m.id}|${task}`)?.score ?? 0))]));

/** The model's evidence-based score for a task, with its parts, or null when there is not enough evidence. */
export function taskScore(modelId: string, task: TaskType): TaskScore | null {
  return SCORES.get(`${modelId}|${task}`) ?? null;
}

/** The score for a task (0-100), or null when not rated. */
export const scoreOf = (modelId: string, task: TaskType): number | null => taskScore(modelId, task)?.score ?? null;

/** The highest score any model in the list has for a task. */
export const bestScore = (task: TaskType): number => BEST.get(task) ?? 0;

/** The model's tier for a task, or null when it is more than the Basic gap below the best, or not rated. */
export function tierOf(modelId: string, task: TaskType): QualityTier | null {
  const score = scoreOf(modelId, task);
  if (score === null) return null;
  const gap = bestScore(task) - score;
  if (gap <= TIER_GAPS.frontier + 1e-9) return "frontier";
  if (gap <= TIER_GAPS.strong + 1e-9) return "strong";
  if (gap <= TIER_GAPS.basic + 1e-9) return "basic";
  return null;
}
