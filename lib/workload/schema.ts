// The one definition of a valid workload. Used to check what we read back from the browser's
// storage today, and later to check the LLM's output and every request the API receives.

import { z } from "zod";
import { MODELS } from "../catalog/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "../catalog/tasks";
import { MAX_INPUT_TOKENS_PER_REQUEST } from "../engine/constants";
import type { WorkloadLine } from "../engine/types";

export const LIMITS = {
  lines: 10,
  labelLength: 60,
  requestsPerMonth: 1_000_000_000,
  inputTokens: MAX_INPUT_TOKENS_PER_REQUEST,
  outputTokens: 100_000,
} as const;

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];
const share = z.number().min(0).max(1);

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().max(LIMITS.labelLength).optional(),
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().int().min(1).max(LIMITS.requestsPerMonth),
  inputTokens: z.number().int().min(1).max(LIMITS.inputTokens),
  outputTokens: z.number().int().min(1).max(LIMITS.outputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  prefixShare: share,
  waitShare: share,
  // Older saved forms don't have this field: treat them as not caching yet rather than discarding them.
  alreadyCaching: z.boolean().default(false),
  keepProvider: z.boolean(),
  allowRouting: z.boolean(),
}) satisfies z.ZodType<WorkloadLine>;

export const workloadSchema = z.array(workloadLineSchema).min(1).max(LIMITS.lines);
