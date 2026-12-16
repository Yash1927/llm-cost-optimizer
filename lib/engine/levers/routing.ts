// Lever 2: send the easy share of requests to a small model; the rest stay on the chosen model.

import { MODELS, getModel } from "../../catalog/models";
import { tierOf } from "../../catalog/tiers";
import type { ModelEntry } from "../../catalog/types";
import { ROUTING_EASY_SHARE } from "../constants";
import { pricesOn } from "../prices";
import type { Slice, WorkloadLine } from "../types";
import { baseCost } from "./base";

/**
 * The cheapest model that is at least Basic for this task. Easy requests do not need more than that,
 * whatever the line's overall quality requirement. Returns undefined when routing would not save money.
 */
export function pickRoutingTarget(line: WorkloadLine, chosen: ModelEntry, asOf: string): ModelEntry | undefined {
  if (!line.allowRouting) return undefined;

  const current = getModel(line.modelId);
  const costOf = (model: ModelEntry) => baseCost(line, line.requestsPerMonth, pricesOn(model, asOf));

  const candidates = MODELS.filter(
    (model) =>
      tierOf(model.id, line.task) !== null && (!line.keepProvider || model.provider === current.provider),
  );
  if (candidates.length === 0) return undefined;

  const cheapest = candidates.reduce((a, b) => (costOf(b) < costOf(a) ? b : a));
  const saves = cheapest.id !== chosen.id && costOf(cheapest) < costOf(chosen);
  return saves ? cheapest : undefined;
}

/** Split a line's traffic between the chosen model and, if routing applies, the small model. */
export function splitTraffic(line: WorkloadLine, chosen: ModelEntry, target: ModelEntry | undefined): Slice[] {
  if (!target) return [{ modelId: chosen.id, requests: line.requestsPerMonth }];
  const easy = line.requestsPerMonth * ROUTING_EASY_SHARE;
  return [
    { modelId: chosen.id, requests: line.requestsPerMonth - easy },
    { modelId: target.id, requests: easy },
  ];
}
