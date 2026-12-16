// Lever 1: move the whole line to the cheapest model that is good enough for the task.

import { MODELS, getModel } from "../../catalog/models";
import { ALLOWED_TIERS } from "../../catalog/tasks";
import { tierOf } from "../../catalog/tiers";
import type { ModelEntry } from "../../catalog/types";
import { pricesOn } from "../prices";
import type { WorkloadLine } from "../types";
import { baseCost } from "./base";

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
 * The cheapest eligible model for this line's mix of input and output tokens.
 * We never recommend a model that costs more than the current one: this is a savings tool,
 * so if nothing eligible is cheaper, the line stays where it is.
 */
export function pickModel(line: WorkloadLine, asOf: string): ModelEntry {
  const current = getModel(line.modelId);
  const costOf = (model: ModelEntry) => baseCost(line, line.requestsPerMonth, pricesOn(model, asOf));

  let best = current;
  let bestCost = costOf(current);
  for (const model of eligibleModels(line)) {
    const cost = costOf(model);
    if (cost < bestCost) {
      best = model;
      bestCost = cost;
    }
  }
  return best;
}
