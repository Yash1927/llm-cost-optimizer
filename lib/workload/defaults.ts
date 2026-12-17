// Starting values for the form. They are typical sizes to get people going, not measurements:
// the form says so, and people are expected to replace them with their own numbers.

import type { TaskType } from "../catalog/tasks";
import type { WorkloadLine } from "../engine/types";

/** Typical tokens per request for each kind of work. */
export const TASK_DEFAULTS: Record<TaskType, { inputTokens: number; outputTokens: number }> = {
  chat: { inputTokens: 1_500, outputTokens: 300 },
  classification: { inputTokens: 600, outputTokens: 20 },
  summarisation: { inputTokens: 4_000, outputTokens: 400 },
  code: { inputTokens: 3_000, outputTokens: 800 },
  rag: { inputTokens: 3_500, outputTokens: 300 },
  agentic: { inputTokens: 8_000, outputTokens: 1_000 },
};

/**
 * Changing the task also changes the token sizes, but only if the person has not typed their own.
 * Their numbers always win.
 */
export function withTask(line: WorkloadLine, task: TaskType): WorkloadLine {
  const old = TASK_DEFAULTS[line.task];
  const untouched = line.inputTokens === old.inputTokens && line.outputTokens === old.outputTokens;
  return { ...line, task, ...(untouched ? TASK_DEFAULTS[task] : {}) };
}

/** A new, empty-ish line. The id comes from the caller so this stays pure. */
export function newLine(id: string): WorkloadLine {
  return {
    id,
    modelId: "openai/gpt-6.2-sol",
    requestsPerMonth: 100_000,
    ...TASK_DEFAULTS.chat,
    task: "chat",
    quality: "good-enough",
    prefixShare: 0.3,
    waitShare: 0,
    alreadyCaching: false,
    keepProvider: false,
    allowRouting: true,
  };
}

/**
 * What a first-time visitor sees: a small team that needs a frontier model for its main product,
 * so the result shows several moves working together rather than one dramatic swap.
 */
export const EXAMPLE_WORKLOAD: WorkloadLine[] = [
  {
    id: "example-coding",
    label: "Coding assistant",
    modelId: "anthropic/claude-fable-5.2",
    requestsPerMonth: 200_000,
    ...TASK_DEFAULTS.code,
    task: "code",
    quality: "frontier",
    prefixShare: 0.6,
    waitShare: 0,
    alreadyCaching: false,
    keepProvider: false,
    allowRouting: true,
  },
  {
    id: "example-summaries",
    label: "Nightly document summaries",
    modelId: "google/gemini-4-carbon",
    requestsPerMonth: 50_000,
    ...TASK_DEFAULTS.summarisation,
    task: "summarisation",
    quality: "good-enough",
    prefixShare: 0.2,
    waitShare: 1,
    alreadyCaching: false,
    keepProvider: true,
    allowRouting: false,
  },
];
