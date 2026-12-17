// Which models are good enough for which task.
// The rule is simple and written down: a model's Intelligence Index score decides its tier,
// with stricter cut-offs for coding and agentic work. A few models have no published score;
// those are placed by judgement, and each judgement carries its own source and reason.
// MODEL_TIERS.md is generated from this file.

import { AA_INDEX, AA_SCORES, LMARENA } from "./benchmarks";
import type { QualityTier, TaskType } from "./tasks";

interface Cutoffs {
  frontier: number;
  strong: number;
  basic: number;
}

/** Coding and agentic tasks break first on weaker models, so they need higher scores. */
const HARD_TASK_CUTOFFS: Cutoffs = { frontier: 57, strong: 50, basic: 35 };
/**
 * Chat, summaries, RAG and classification are more forgiving, so the Basic bar is low. "Strong" still
 * means about 70% of the best score (65): a model at half the top score is not "good enough" for a team
 * that cares about quality, so those only appear when someone picks "cheapest that works".
 */
const GENERAL_TASK_CUTOFFS: Cutoffs = { frontier: 57, strong: 45, basic: 10 };

export const CUTOFFS: Record<TaskType, Cutoffs> = {
  code: HARD_TASK_CUTOFFS,
  agentic: HARD_TASK_CUTOFFS,
  chat: GENERAL_TASK_CUTOFFS,
  summarisation: GENERAL_TASK_CUTOFFS,
  rag: GENERAL_TASK_CUTOFFS,
  classification: GENERAL_TASK_CUTOFFS,
};

export interface Judgement {
  tiers: Partial<Record<TaskType, QualityTier>>;
  reason: string;
  sourceUrl: string;
}

/** Models with no Intelligence Index score. Tasks not listed are "not rated" and never recommended. */
export const JUDGEMENTS: Record<string, Judgement> = {
  "google/gemini-3.8-flash": {
    tiers: { chat: "strong", summarisation: "strong", rag: "strong", classification: "strong", code: "basic", agentic: "basic" },
    reason:
      "Not on the Intelligence Index. On LMArena it scores 1,496, just above Gemini 4 Hydrogen (1,495), which is Strong, so it is Strong for language tasks. Google describes it as a model \"for software engineering, autonomous agents\", but with no coding score we keep it at Basic for code and agentic work.",
    sourceUrl: LMARENA.url,
  },
  "mistral/ministral-3-3b": {
    tiers: { classification: "basic" },
    reason:
      "Not scored on the Intelligence Index. Mistral calls it \"a tiny and efficient model\", which fits simple, high-volume classification only.",
    sourceUrl: "https://docs.mistral.ai/getting-started/models/models_overview/",
  },
};

function tierFromScore(score: number, cutoffs: Cutoffs): QualityTier | null {
  if (score >= cutoffs.frontier) return "frontier";
  if (score >= cutoffs.strong) return "strong";
  if (score >= cutoffs.basic) return "basic";
  return null;
}

/** The model's tier for a task, or null when it is not suitable or not rated. */
export function tierOf(modelId: string, task: TaskType): QualityTier | null {
  const judged = JUDGEMENTS[modelId];
  if (judged) return judged.tiers[task] ?? null;
  const scored = AA_SCORES[modelId];
  if (!scored) return null;
  return tierFromScore(scored.score, CUTOFFS[task]);
}

/** One line explaining where a model's tier for a task comes from. */
export function tierEvidence(modelId: string, task: TaskType): string {
  const judged = JUDGEMENTS[modelId];
  if (judged) return judged.reason;
  const scored = AA_SCORES[modelId];
  if (!scored) return "No public benchmark found, so we do not recommend it.";
  return `${AA_INDEX.name}: ${scored.score} (${scored.variant}). Cut-offs for ${task}: Frontier ${CUTOFFS[task].frontier}+, Strong ${CUTOFFS[task].strong}+, Basic ${CUTOFFS[task].basic}+.`;
}
