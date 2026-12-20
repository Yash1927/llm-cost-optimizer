// Runs the four levers on each workload line in a fixed order, then adds the lines up.
// Order: model -> routing -> caching -> waiting -> Meterline. Each step only sees the cost the
// previous step left, so the savings always add up exactly to the total and nothing is counted twice.

import { CATALOG_VERSION, MODELS, PROVIDER_NAMES, getModel } from "../catalog/models";
import { REQUIREMENT_LABELS, TASK_LABELS } from "../catalog/tasks";
import type { TaskType } from "../catalog/tasks";
import { scoreOf, tierOf } from "../catalog/tiers";
import type { ModelEntry } from "../catalog/types";
import {
  EFFICIENT_SAVINGS_SHARE,
  HIGH_SAVINGS_MONTHLY,
  LOW_SAVINGS_MONTHLY,
  METERLINE_DISCOUNT,
  NEAR_MISS_POINTS,
  QUALITY_STEP_UP_SHARE,
  ROUTING_EASY_SHARE,
  SWITCH_COST_SHARE,
} from "./constants";
import { baseCost } from "./levers/base";
import { costWithCaching } from "./levers/caching";
import { meetsBar, minimumScore, modelCandidates, modelOnlyCost } from "./levers/model";
import { pickRoutingTarget, splitTraffic } from "./levers/routing";
import { costWithWaiting } from "./levers/wait";
import { pricesOn } from "./prices";
import type { CostSteps, Lever, LineResult, ModelOption, OptionRole, Verdict, WorkloadLine, WorkloadResult } from "./types";

export interface Plan {
  steps: Omit<CostSteps, "current">;
  routedTo?: ModelEntry;
}

export interface Planned {
  model: ModelEntry;
  plan: Plan;
  score: number | null;
  meetsBar: boolean;
  /** Final monthly cost, plus the switching allowance when the model is from another provider. Used only to choose. */
  effectiveCost: number;
}

/** What a line costs before our changes: list price, or list price with caching if the team already caches. */
function costToday(line: WorkloadLine, requests: number, prices: ReturnType<typeof pricesOn>): number {
  return line.alreadyCaching ? costWithCaching(line, requests, prices) : baseCost(line, requests, prices);
}

/** Cost of running a line on `chosen`, with routing, caching and waiting applied in order. */
export function planFor(line: WorkloadLine, chosen: ModelEntry, asOf: string): Plan {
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

/** Higher score first, then lower cost, then the order of the price list, so every run picks the same model. */
const byScoreThenCost = (a: Planned, b: Planned) => (b.score ?? -1) - (a.score ?? -1) || a.effectiveCost - b.effectiveCost;

/**
 * The pick, among models that meet the bar:
 * 1. find the lowest final cost, counting a switching allowance for another provider (SWITCH_COST_SHARE of today's bill);
 * 2. unless the user asked for the cheapest, take the highest-scoring model that costs at most QUALITY_STEP_UP_SHARE more.
 * When nothing meets the bar for less than today, the line stays on today's model.
 */
export function choose(pool: Planned[], line: Pick<WorkloadLine, "quality">, current: Planned): Planned {
  if (pool.length === 0) return current;
  const cheapest = pool.reduce((a, b) => (b.effectiveCost < a.effectiveCost - 1e-9 ? b : a));
  if (line.quality === "cheapest") return cheapest;
  // Never step up to something that costs more than keeping today's model with the cheaper settings.
  const ceiling = Math.min(cheapest.effectiveCost * (1 + QUALITY_STEP_UP_SHARE), current.plan.steps.afterWait);
  const affordable = pool.filter((p) => p === cheapest || p.effectiveCost <= ceiling + 1e-9);
  return [...affordable].sort(byScoreThenCost)[0];
}

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const scoreText = (score: number | null) => (score === null ? "not rated" : `${Math.round(score)}/100`);

function tradeOffFor(option: Planned, current: ModelEntry, task: TaskType, minimum: number, staying: number): string {
  const { model } = option;
  if (model.id === current.id) {
    return option.meetsBar
      ? "Your current model, with the cheaper settings applied."
      : "Your current model, with the cheaper settings applied. It is rated below the bar you chose for this task.";
  }
  const parts: string[] = [];
  if (!option.meetsBar) parts.push(`Just below the bar you chose (needs ${minimum.toFixed(1)}, scores ${option.score?.toFixed(1) ?? "–"}), so we do not pick it.`);
  else if (option.plan.steps.afterWait > staying + 1e-9) parts.push("Meets your bar, but costs more than staying on your model with the cheaper settings.");
  parts.push(model.provider === current.provider ? "Same provider, no new contract." : `New provider: ${PROVIDER_NAMES[model.provider]}.`);
  const score = option.score;
  const currentScore = scoreOf(current.id, task);
  if (score !== null && currentScore !== null && score < currentScore - 0.5) {
    parts.push(`Scores ${Math.round(currentScore - score)} points below your model for this task: test it on real traffic first.`);
  } else if (score !== null && currentScore !== null && score > currentScore + 0.5) {
    parts.push(`Scores ${Math.round(score - currentScore)} points above your model for this task.`);
  }
  if (!model.wait) parts.push("No batch discount.");
  if (model.peak) parts.push("Cheapest off-peak.");
  return parts.join(" ");
}

function reasonFor(line: WorkloadLine, result: Omit<LineResult, "reason" | "options">): string {
  const current = getModel(line.modelId);
  const chosen = getModel(result.chosenModelId);
  const task = TASK_LABELS[line.task].toLowerCase();
  const entries = Object.entries(result.savings) as [Lever, number][];
  const [biggest, amount] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));

  // The user runs a model below their own bar, and every model that meets it costs at least as much as staying, so we keep theirs.
  const keptBelowBar =
    chosen.id === current.id && !meetsBar(current.id, line.task, result.minimumScore)
      ? `Every model that meets "${REQUIREMENT_LABELS[line.quality]}" for ${task} costs as much as or more than staying on ${current.name} with the cheaper settings, so we kept it.`
      : null;

  if (amount <= 0) {
    return keptBelowBar ?? `No model that meets "${REQUIREMENT_LABELS[line.quality]}" for ${task} saves enough to be worth a switch from ${current.name}.`;
  }
  const lever = leverReason(line, result, biggest);
  return keptBelowBar ? `${keptBelowBar} ${lever}` : lever;
}

function leverReason(line: WorkloadLine, result: Omit<LineResult, "reason" | "options">, biggest: Lever): string {
  const current = getModel(line.modelId);
  const chosen = getModel(result.chosenModelId);
  const task = TASK_LABELS[line.task].toLowerCase();
  switch (biggest) {
    case "model": {
      const cheaper = percent(result.steps.current - result.steps.afterModel, result.steps.current);
      const chosenScore = scoreOf(chosen.id, line.task);
      const currentScore = scoreOf(current.id, line.task);
      const compare = currentScore === null ? "" : ` (${current.name}: ${scoreText(currentScore)})`;
      return `${chosen.name} scores ${scoreText(chosenScore)} for ${task}${compare} on task-specific benchmarks, and on its own cuts this workload's cost by ${cheaper}%.`;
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

/**
 * Up to three options that are real alternatives, not three near-copies of the pick:
 * the pick, the best-rated option that still costs less than today, the best option that keeps today's provider
 * (or, when the pick already does, the cheapest option), then any other model that meets the bar, then today's
 * model with the cheaper settings, then a cheaper model just under the bar. Shown cheapest first.
 */
function optionsFor(pool: Planned[], chosen: Planned, current: Planned, line: WorkloadLine, minimum: number, nearMiss: Planned[]): ModelOption[] {
  const picked: { entry: Planned; role: OptionRole }[] = [{ entry: chosen, role: "best-value" }];
  const has = (p: Planned) => picked.some((x) => x.entry.model.id === p.model.id);
  const add = (entry: Planned | undefined, role: OptionRole) => {
    if (entry && !has(entry) && picked.length < 3) picked.push({ entry, role });
  };

  add([...pool].sort(byScoreThenCost)[0], "highest-rated");
  if (chosen.model.provider !== current.model.provider) {
    const sameProvider = pool.filter((p) => p.model.provider === current.model.provider);
    add(sameProvider.length > 0 ? choose(sameProvider, line, current) : current, "same-provider");
  }
  add([...pool].sort((a, b) => a.plan.steps.afterWait - b.plan.steps.afterWait)[0], "lowest-cost");
  for (const entry of [...pool].sort((a, b) => a.effectiveCost - b.effectiveCost)) add(entry, "also-qualifies");
  add(current, "today");
  for (const entry of nearMiss) add(entry, "near-miss");

  const staying = current.plan.steps.afterWait;
  const sorted = [...picked].sort((a, b) => a.entry.plan.steps.afterWait - b.entry.plan.steps.afterWait || Number(b.entry === chosen) - Number(a.entry === chosen));
  return sorted.map(({ entry, role }) => ({
    modelId: entry.model.id,
    role: entry.model.id === current.model.id && role !== "best-value" ? "today" : role,
    tier: tierOf(entry.model.id, line.task),
    score: entry.score,
    meetsBar: entry.meetsBar,
    isCurrent: entry.model.id === current.model.id,
    isRecommended: entry.model.id === chosen.model.id,
    monthlyCost: entry.plan.steps.afterWait,
    tradeOff: tradeOffFor(entry, current.model, line.task, minimum, staying),
  }));
}

export function analyzeLine(line: WorkloadLine, asOf: string): LineResult {
  const current = getModel(line.modelId);
  const today = costToday(line, line.requestsPerMonth, pricesOn(current, asOf));
  const minimum = minimumScore(line.task, line.quality, line.modelId);

  const planned: Planned[] = modelCandidates(line, asOf).map((model) => {
    const plan = planFor(line, model, asOf);
    const switching = model.provider === current.provider ? 0 : SWITCH_COST_SHARE * today;
    return {
      model,
      plan,
      score: scoreOf(model.id, line.task),
      meetsBar: meetsBar(model.id, line.task, minimum),
      effectiveCost: plan.steps.afterWait + switching,
    };
  });
  const currentPlanned = planned[0];
  // Only models that meet the bar can be picked. Today's model is in the pool when it meets the bar too.
  const pool = planned.filter((p) => p.meetsBar);
  // A pick never costs more than staying on today's model with the cheaper settings. When today's model is below the
  // bar and every model that meets it costs more than that, we keep today's model and say so.
  const staying = currentPlanned.plan.steps.afterWait;
  const best = choose(pool.filter((p) => p.plan.steps.afterWait <= staying + 1e-9), line, currentPlanned);
  const { steps: planStepsOfBest, routedTo } = best.plan;

  const steps: CostSteps = { current: today, ...planStepsOfBest };
  const partial = {
    line,
    chosenModelId: best.model.id,
    routedModelId: routedTo?.id,
    minimumScore: minimum,
    steps,
    savings: savingsFrom(steps),
    meterlineSaving: steps.afterWait - steps.withMeterline,
  };

  // Cheaper models just under the bar: shown in the comparison when there is room, never picked.
  const currentCost = modelOnlyCost(line, current, asOf);
  const nearMiss: Planned[] = MODELS.filter((model) => {
    const score = scoreOf(model.id, line.task);
    if (score === null || score >= minimum - 1e-9 || score < minimum - NEAR_MISS_POINTS) return false;
    if (model.id === current.id || (line.keepProvider && model.provider !== current.provider)) return false;
    return modelOnlyCost(line, model, asOf) < currentCost - 1e-9;
  })
    .map((model) => ({ model, plan: planFor(line, model, asOf), score: scoreOf(model.id, line.task), meetsBar: false, effectiveCost: Infinity }))
    .sort(byScoreThenCost);

  return { ...partial, reason: reasonFor(line, partial), options: optionsFor(pool, best, currentPlanned, line, minimum, nearMiss) };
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
