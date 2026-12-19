// What the LLM must return when it reads a plain-English description, checked in code before anything
// reaches the form. Unknown values come back as null and are filled with marked defaults, so the model
// is never pushed to invent a number.

import { z } from "zod";
import { MODELS } from "../catalog/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "../catalog/tasks";
import type { WorkloadLine } from "../engine/types";
import { TASK_DEFAULTS } from "../workload/defaults";
import { LIMITS } from "../workload/schema";

/** Fields the LLM can fill in, and so the fields we can mark as "AI estimate". */
export const INFERABLE_FIELDS = ["modelId", "requestsPerMonth", "inputTokens", "outputTokens", "task", "quality", "prefixShare", "waitShare"] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

/** LLMs sometimes write numbers as strings ("40000"). Accept those, and round counts to whole numbers. */
const toNumber = (value: unknown) => (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : value);
const count = (max: number) => z.preprocess((v) => (typeof toNumber(v) === "number" ? Math.round(toNumber(v) as number) : v), z.number().int().min(1).max(max));
const share = z.preprocess(toNumber, z.number().min(0).max(1));

export const extractedLineSchema = z.object({
  // One bad field (a near-miss model id, 80 instead of 0.8, "varies") becomes "unknown" and gets a marked
  // default, instead of throwing away the whole answer. Only task and lines must be right.
  label: z.string().trim().min(1).max(LIMITS.labelLength).nullable().catch(null),
  modelId: z.enum(modelIds).nullable().catch(null),
  task: z.enum(TASK_TYPES),
  requestsPerMonth: count(LIMITS.requestsPerMonth).nullable().catch(null),
  inputTokens: count(LIMITS.inputTokens).nullable().catch(null),
  outputTokens: count(LIMITS.outputTokens).nullable().catch(null),
  quality: z.enum(QUALITY_REQUIREMENTS).nullable().catch(null),
  prefixShare: share.nullable().catch(null),
  waitShare: share.nullable().catch(null),
  totalTokensPerMonth: count(10_000_000_000).nullable().optional().catch(null),
  alreadyCaching: z.boolean().nullable().optional().catch(null),
  /**
   * Fields the model estimated rather than read from the text. This list only decides which values get an
   * "AI estimate" badge, so names we don't know (the model once listed "label") are dropped, not fatal.
   */
  inferred: z
    .array(z.string().max(40))
    .max(20)
    .transform((names) => names.filter((name): name is InferableField => (INFERABLE_FIELDS as readonly string[]).includes(name))),
});

export const extractionSchema = z.object({
  lines: z.array(extractedLineSchema).min(1).max(LIMITS.lines),
});

export type Extraction = z.infer<typeof extractionSchema>;

/** Values used when the description does not say. Every one of them is marked as an estimate. */
export const INTAKE_DEFAULTS = {
  modelId: "openai/gpt-6.2-sol",
  requestsPerMonth: 100_000,
  quality: "good-enough",
  prefixShare: 0.3,
  waitShare: 0,
} as const;

export interface IntakeResult {
  lines: WorkloadLine[];
  /** For each line id, the fields that were estimated (by the LLM or by our defaults). */
  inferred: Record<string, InferableField[]>;
}

/** Turn a checked extraction into form lines, filling gaps with defaults and marking every guess. */
export function toWorkload(extraction: Extraction, makeId: () => string): IntakeResult {
  const inferred: Record<string, InferableField[]> = {};
  const lines = extraction.lines.map((item): WorkloadLine => {
    const id = makeId();
    const guessed = new Set<InferableField>(item.inferred);
    const pick = <K extends InferableField, V>(field: K, value: V | null, fallback: V): V => {
      if (value !== null) return value;
      guessed.add(field);
      return fallback;
    };
    const tokens = TASK_DEFAULTS[item.task];
    const modelId = pick("modelId", item.modelId, INTAKE_DEFAULTS.modelId);
    const inputTokens = pick("inputTokens", item.inputTokens, tokens.inputTokens);
    const outputTokens = pick("outputTokens", item.outputTokens, tokens.outputTokens);

    // A request count the visitor gave always wins. A total ("50k tokens a day") is only used when no count was given.
    let requestsPerMonth: number;
    if (item.requestsPerMonth === null && item.totalTokensPerMonth) {
      requestsPerMonth = Math.min(LIMITS.requestsPerMonth, Math.max(1, Math.round(item.totalTokensPerMonth / (inputTokens + outputTokens))));
      guessed.add("requestsPerMonth");
    } else {
      requestsPerMonth = pick("requestsPerMonth", item.requestsPerMonth, INTAKE_DEFAULTS.requestsPerMonth);
    }

    // They named their model and didn't say quality can drop, so don't assume it can.
    const namedModel = item.modelId !== null && !item.inferred.includes("modelId");
    const quality = pick("quality", item.quality, namedModel ? "frontier" : INTAKE_DEFAULTS.quality);

    const line: WorkloadLine = {
      id,
      label: item.label ?? undefined,
      modelId,
      task: item.task,
      requestsPerMonth,
      inputTokens,
      outputTokens,
      quality,
      prefixShare: pick("prefixShare", item.prefixShare, INTAKE_DEFAULTS.prefixShare),
      waitShare: pick("waitShare", item.waitShare, INTAKE_DEFAULTS.waitShare),
      alreadyCaching: item.alreadyCaching === true,
      keepProvider: false,
      allowRouting: true,
    };
    inferred[id] = INFERABLE_FIELDS.filter((field) => guessed.has(field));
    return line;
  });
  return { lines, inferred };
}
