// Lever 2: send the easy share of requests to a cheaper model; the rest stay on the chosen model.

import { MODELS } from "../../catalog/models";
import type { QualityRequirement } from "../../catalog/tasks";
import type { ModelEntry } from "../../catalog/types";
import { ROUTING_EASY_SHARE } from "../constants";
import { pricesOn } from "../prices";
import type { Slice, WorkloadLine } from "../types";
import { baseCost } from "./base";
import { meetsBar, minimumScore } from "./model";

/**
 * Easy requests (greetings, short follow-ups, simple lookups) need less than the hard ones, so they may go one
 * quality step down, never further: a "must stay frontier" line routes only to models that would pass "good enough",
 * and other lines only to models rated at least Basic for the task.
 */
const EASY_REQUESTS_NEED: Record<QualityRequirement, QualityRequirement> = {
  frontier: "good-enough",
  "good-enough": "cheapest",
  cheapest: "cheapest",
};

/**
 * The cheapest model from the chosen model's provider that still meets the easy-request bar. Staying with one
 * provider keeps one API, one bill and one place to set up the router. Returns undefined when routing would not save money.
 */
export function pickRoutingTarget(line: WorkloadLine, chosen: ModelEntry, asOf: string): ModelEntry | undefined {
  if (!line.allowRouting) return undefined;

  const minimum = minimumScore(line.task, EASY_REQUESTS_NEED[line.quality], line.modelId);
  const costOf = (model: ModelEntry) => baseCost(line, line.requestsPerMonth, pricesOn(model, asOf));

  const candidates = MODELS.filter((model) => model.provider === chosen.provider && model.id !== chosen.id && meetsBar(model.id, line.task, minimum));
  if (candidates.length === 0) return undefined;

  const cheapest = candidates.reduce((a, b) => (costOf(b) < costOf(a) ? b : a));
  return costOf(cheapest) < costOf(chosen) ? cheapest : undefined;
}

/** Split a line's traffic between the chosen model and, if routing applies, the cheaper model. */
export function splitTraffic(line: WorkloadLine, chosen: ModelEntry, target: ModelEntry | undefined): Slice[] {
  if (!target) return [{ modelId: chosen.id, requests: line.requestsPerMonth }];
  const easy = line.requestsPerMonth * ROUTING_EASY_SHARE;
  return [
    { modelId: chosen.id, requests: line.requestsPerMonth - easy },
    { modelId: target.id, requests: easy },
  ];
}
