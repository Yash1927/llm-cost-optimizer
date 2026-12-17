// Runs the four levers on each workload line in a fixed order, then adds the lines up.
// Order: model -> routing -> caching -> waiting -> Meterline. Each step only sees the cost the
// previous step left, so the savings always add up exactly to the total and nothing is counted twice.

import { CATALOG_VERSION, PROVIDER_NAMES, getModel } from "../catalog/models";
import { ALLOWED_TIERS, REQUIREMENT_LABELS, TASK_LABELS, TIER_LABELS } from "../catalog/tasks";
import type { QualityTier, TaskType } from "../catalog/tasks";
import { tierOf } from "../catalog/tiers";
import type { ModelEntry } from "../catalog/types";
import {
  EFFICIENT_SAVINGS_SHARE,
  HIGH_SAVINGS_MONTHLY,
  LOW_SAVINGS_MONTHLY,
  METERLINE_DISCOUNT,
  ROUTING_EASY_SHARE,
} from "./constants";
import { baseCost } from "./levers/base";
import { costWithCaching } from "./levers/caching";
import { modelCandidates } from "./levers/model";
import { pickRoutingTarget, splitTraffic } from "./levers/routing";
import { costWithWaiting } from "./levers/wait";
import { pricesOn } from "./prices";
import type { CostSteps, Lever, LineResult, ModelOption, Verdict, WorkloadLine, WorkloadResult } from "./types";

interface Plan {
  steps: Omit<CostSteps, "current">;
  routedTo?: ModelEntry;
}

/** Cost of running a line on `chosen`, with routing, caching and waiting applied in order. */
/** What a line costs before our changes: list price, or list price with caching if the team already caches. */
function costToday(line: WorkloadLine, requests: number, prices: ReturnType<typeof pricesOn>): number {
  return line.alreadyCaching ? costWithCaching(line, requests, prices) : baseCost(line, requests, prices);
}

function planFor(line: WorkloadLine, chosen: ModelEntry, asOf: string): Plan {
  const routedTo = pickRoutingTarget(line, chosen, asOf);
  const slices = splitTraffic(line, chosen, routedTo);

  let afterRouting = 0;
  let afterCaching = 0;
  let afterWait = 0;
  for (const slice of slices) {
    const model = getModel(slice.modelId);
    const prices = pricesOn(model, asOf);
    const normal = baseCost(line, slice.requests, prices);
    const cached = costWithCaching(line, slice.requests, prices);
    // Already caching: caching is part of the starting point, so it is not counted as a saving here.
    afterRouting += line.alreadyCaching ? cached : normal;
    afterCaching += cached;
    afterWait += costWithWaiting(line, model, normal, cached);
  }

  const afterModel = costToday(line, line.requestsPerMonth, pricesOn(chosen, asOf));
  const withMeterline = afterWait * (1 - METERLINE_DISCOUNT);
  return { steps: { afterModel, afterRouting, afterCaching, afterWait, withMeterline }, routedTo };
}

function savingsFrom(steps: CostSteps): Record<Lever, number> {
  return {
    model: steps.current - steps.afterModel,
    routing: steps.afterModel - steps.afterRouting,
    caching: steps.afterRouting - steps.afterCaching,
    wait: steps.afterCaching - steps.afterWait,
  };
}

const TIER_RANK: Record<QualityTier, number> = { frontier: 3, strong: 2, basic: 1 };

function tradeOffFor(model: ModelEntry, current: ModelEntry, task: TaskType): string {
  if (model.id === current.id) return "Your current model, with the cheaper settings applied.";
  const parts: string[] = [];
  parts.push(model.provider === current.provider ? "Same provider, no new contract." : `New provider: ${PROVIDER_NAMES[model.provider]}.`);
  const tier = tierOf(model.id, task);
  const currentTier = tierOf(current.id, task);
  if (tier && currentTier && TIER_RANK[tier] < TIER_RANK[currentTier]) {
    parts.push(`Rated ${TIER_LABELS[tier]}, below your ${TIER_LABELS[currentTier]} model today: test it on real traffic first.`);
  } else if (tier === "basic") {
    parts.push("Basic quality for this task: test it on real traffic first.");
  }
  if (!model.wait) parts.push("No batch discount.");
  if (model.peak) parts.push("Cheapest off-peak.");
  return parts.join(" ");
}

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function reasonFor(line: WorkloadLine, result: Omit<LineResult, "reason" | "options">): string {
  const current = getModel(line.modelId);
  const chosen = getModel(result.chosenModelId);
  const entries = Object.entries(result.savings) as [Lever, number][];
  const [biggest, amount] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));

  if (amount <= 0) {
    const task = TASK_LABELS[line.task].toLowerCase();
    const currentTier = tierOf(current.id, line.task);
    if (currentTier && ALLOWED_TIERS[line.quality].includes(currentTier)) {
      return `${current.name} is already the cheapest setup that meets "${REQUIREMENT_LABELS[line.quality]}" for ${task}.`;
    }
    // The user runs a model below their own bar; every model that meets it costs more, so we keep theirs.
    return `Every model that meets "${REQUIREMENT_LABELS[line.quality]}" for ${task} costs more than ${current.name}, so we kept it.`;
  }

  switch (biggest) {
    case "model": {
      const tier = TIER_LABELS[tierOf(chosen.id, line.task)!];
      const cheaper = percent(result.steps.current - result.steps.afterModel, result.steps.current);
      return `${chosen.name} is rated ${tier} for ${TASK_LABELS[line.task].toLowerCase()} and on its own cuts this workload's cost by ${cheaper}% compared with ${current.name}.`;
    }
    case "routing":
      return `About ${Math.round(ROUTING_EASY_SHARE * 100)}% of requests are simple enough for ${getModel(result.routedModelId!).name}, which costs far less per token.`;
    case "caching":
      return `${Math.round(line.prefixShare * 100)}% of every prompt repeats, and cached tokens cost a fraction of normal input.`;
    case "wait":
      return chosen.wait?.kind === "off-peak"
        ? `${Math.round(line.waitShare * 100)}% of requests can wait, so they can run in DeepSeek's half-price off-peak hours.`
        : `${Math.round(line.waitShare * 100)}% of requests can wait, so they can use the batch API at half price.`;
  }
}

export function analyzeLine(line: WorkloadLine, asOf: string): LineResult {
  const current = getModel(line.modelId);
  const planned = modelCandidates(line, asOf).map((model) => ({ model, plan: planFor(line, model, asOf) }));

  // The cheapest final bill wins. The current model comes first in the list, so on a tie we keep it:
  // switching has a cost of its own that no price list shows.
  const best = planned.reduce((a, b) => (b.plan.steps.afterWait < a.plan.steps.afterWait - 1e-9 ? b : a));
  const { steps: planStepsOfBest, routedTo } = best.plan;

  const steps: CostSteps = { current: costToday(line, line.requestsPerMonth, pricesOn(current, asOf)), ...planStepsOfBest };
  const partial = {
    line,
    chosenModelId: best.model.id,
    routedModelId: routedTo?.id,
    steps,
    savings: savingsFrom(steps),
    meterlineSaving: steps.afterWait - steps.withMeterline,
  };

  // The comparison table comes from the same list, so it can never show a cheaper model than the one we recommend.
  const options: ModelOption[] = [...planned]
    .sort((a, b) => a.plan.steps.afterWait - b.plan.steps.afterWait)
    .slice(0, 3)
    .map(({ model, plan }) => ({
      modelId: model.id,
      tier: tierOf(model.id, line.task),
      isCurrent: model.id === current.id,
      isRecommended: model.id === best.model.id,
      monthlyCost: plan.steps.afterWait,
      tradeOff: tradeOffFor(model, current, line.task),
    }));

  return { ...partial, reason: reasonFor(line, partial), options };
}

function verdictFor(current: number, monthlySaving: number): Verdict {
  if (monthlySaving >= HIGH_SAVINGS_MONTHLY) return "high";
  if (monthlySaving < LOW_SAVINGS_MONTHLY || monthlySaving < current * EFFICIENT_SAVINGS_SHARE) return "low";
  return "normal";
}

/** Analyse every line and add them up. `asOf` (YYYY-MM-DD) picks which announced prices apply. */
export function analyzeWorkload(lines: WorkloadLine[], asOf: string): WorkloadResult {
  const results = lines.map((line) => analyzeLine(line, asOf));
  const sum = (pick: (r: LineResult) => number) => results.reduce((total, r) => total + pick(r), 0);

  const totals: CostSteps = {
    current: sum((r) => r.steps.current),
    afterModel: sum((r) => r.steps.afterModel),
    afterRouting: sum((r) => r.steps.afterRouting),
    afterCaching: sum((r) => r.steps.afterCaching),
    afterWait: sum((r) => r.steps.afterWait),
    withMeterline: sum((r) => r.steps.withMeterline),
  };
  const monthlySaving = totals.current - totals.afterWait;

  return {
    lines: results,
    totals,
    savings: savingsFrom(totals),
    monthlySaving,
    annualSaving: monthlySaving * 12,
    meterlineSaving: totals.afterWait - totals.withMeterline,
    verdict: verdictFor(totals.current, monthlySaving),
    pricesAsOf: `${asOf} (catalog ${CATALOG_VERSION})`,
  };
}
