// Lever 1: move the whole line to a cheaper model that is good enough for the task.

import { MODELS, getModel } from "../../catalog/models";
import { ALLOWED_TIERS } from "../../catalog/tasks";
import { tierOf } from "../../catalog/tiers";
import type { ModelEntry } from "../../catalog/types";
import { pricesOn } from "../prices";
import type { WorkloadLine } from "../types";
import { baseCost } from "./base";
import { costWithCaching } from "./caching";

/** Models that meet the line's quality requirement for its task (and its provider, if the user asked). */
export function eligibleModels(line: WorkloadLine): ModelEntry[] {
  const current = getModel(line.modelId);
  const allowed = ALLOWED_TIERS[line.quality];
  return MODELS.filter((model) => {
    if (line.keepProvider && model.provider !== current.provider) return false;
    const tier = tierOf(model.id, line.task);
    return tier !== null && allowed.includes(tier);
  });
}

/**
 * Models we may move this line to: every model that meets its quality bar and costs no more than
 * the current one before any other saving, plus the current model itself (staying put is always
 * an option). The engine then recommends whichever ends up cheapest once routing, caching and
 * waiting are applied, so the "cheaper model" step can never add cost.
 */
export function modelCandidates(line: WorkloadLine, asOf: string): ModelEntry[] {
  const current = getModel(line.modelId);
  // A team that already caches is compared with caching on both sides, so the model step stays like for like.
  const costOf = (model: ModelEntry) => {
    const prices = pricesOn(model, asOf);
    return line.alreadyCaching ? costWithCaching(line, line.requestsPerMonth, prices) : baseCost(line, line.requestsPerMonth, prices);
  };
  const limit = costOf(current);
  return [current, ...eligibleModels(line).filter((m) => m.id !== current.id && costOf(m) <= limit)];
}
