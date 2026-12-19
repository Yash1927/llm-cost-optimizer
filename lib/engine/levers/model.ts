// Lever 1: move the whole line to a cheaper model that is good enough for the task.

import { MODELS, getModel } from "../../catalog/models";
import type { QualityRequirement, TaskType } from "../../catalog/tasks";
import { TIER_GAPS, bestScore, scoreOf } from "../../catalog/tiers";
import type { ModelEntry } from "../../catalog/types";
import { GOOD_ENOUGH_MAX_DROP } from "../constants";
import { pricesOn } from "../prices";
import type { WorkloadLine } from "../types";
import { baseCost } from "./base";
import { costWithCaching } from "./caching";

/**
 * The lowest task score (0-100) a model needs to meet a quality requirement.
 * - Must stay frontier: within the Frontier band of the best model for the task.
 * - Good enough: within GOOD_ENOUGH_MAX_DROP points of today's model, and never below the Strong band.
 *   So the bar follows the model the team chose: a team on a top model gets a strong replacement.
 * - Cheapest that works: anything in the Basic band or above.
 */
export function minimumScore(task: TaskType, quality: QualityRequirement, currentModelId: string): number {
  const best = bestScore(task);
  if (quality === "frontier") return best - TIER_GAPS.frontier;
  if (quality === "cheapest") return best - TIER_GAPS.basic;
  const strongFloor = best - TIER_GAPS.strong;
  const current = scoreOf(currentModelId, task);
  return current === null ? strongFloor : Math.max(strongFloor, current - GOOD_ENOUGH_MAX_DROP);
}

/** True when the model has a score for the task at or above the minimum. Unrated models never qualify. */
export function meetsBar(modelId: string, task: TaskType, minimum: number): boolean {
  const score = scoreOf(modelId, task);
  return score !== null && score >= minimum - 1e-9;
}

/** Models that meet the line's quality requirement for its task (and its provider, if the user asked). */
export function eligibleModels(line: WorkloadLine): ModelEntry[] {
  const current = getModel(line.modelId);
  const minimum = minimumScore(line.task, line.quality, line.modelId);
  return MODELS.filter((model) => {
    if (line.keepProvider && model.provider !== current.provider) return false;
    return meetsBar(model.id, line.task, minimum);
  });
}

/** Monthly cost of a model for the line before routing and batch, like for like with today (caching on if the team caches). */
export function modelOnlyCost(line: WorkloadLine, model: ModelEntry, asOf: string): number {
  const prices = pricesOn(model, asOf);
  return line.alreadyCaching ? costWithCaching(line, line.requestsPerMonth, prices) : baseCost(line, line.requestsPerMonth, prices);
}

/**
 * Models we may move this line to: every model that meets its quality bar and costs less than the current one
 * before any other saving, plus the current model itself (staying put is always an option). The engine then
 * chooses among them in analyze.ts, so the "cheaper model" step can never add cost.
 */
export function modelCandidates(line: WorkloadLine, asOf: string): ModelEntry[] {
  const current = getModel(line.modelId);
  const limit = modelOnlyCost(line, current, asOf);
  return [current, ...eligibleModels(line).filter((m) => m.id !== current.id && modelOnlyCost(line, m, asOf) < limit - 1e-9)];
}
