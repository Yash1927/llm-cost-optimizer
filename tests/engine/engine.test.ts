import { describe, expect, it } from "vitest";
import { MODELS, getModel } from "../../lib/catalog/models";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "../../lib/catalog/tasks";
import { EVIDENCE } from "../../lib/catalog/benchmarks";
import { MIN_COVERAGE, TASK_WEIGHTS, bestScore, scoreOf, taskScore, tierOf } from "../../lib/catalog/tiers";
import { analyzeLine, analyzeWorkload, choose, planFor, type Planned } from "../../lib/engine/analyze";
import { GOOD_ENOUGH_MAX_DROP, NEAR_MISS_POINTS, QUALITY_STEP_UP_SHARE, ROUTING_EASY_SHARE, SWITCH_COST_SHARE } from "../../lib/engine/constants";
import { minimumScore } from "../../lib/engine/levers/model";
import { cacheWrites, costWithCaching } from "../../lib/engine/levers/caching";
import { waitDiscount } from "../../lib/engine/levers/wait";
import { evenTrafficFactor, pricesOn } from "../../lib/engine/prices";
import { LEVERS, type WorkloadLine } from "../../lib/engine/types";
import { TODAY, makeLine } from "./helpers";

describe("current cost", () => {
  it("multiplies tokens by the published per-token prices", () => {
    // Claude Sonnet 5.5: $2 input / $10 output per 1M tokens.
    // 10,000 requests x (1,000 x $2 + 200 x $10) / 1M = $40
    const result = analyzeLine(makeLine(), TODAY);
    expect(result.steps.current).toBeCloseTo(40, 6);
  });
});

describe("model lever", () => {
  it("picks on the task's own evidence, not on price within a coarse tier", () => {
    // Code, "good enough", from Claude Fable 5.2 (code score 92.1). The bar is the higher of the Strong band
    // (98.2 - 15 = 83.2) and Fable minus 10 (82.1). GPT-6.1 Terra (82.9) is cheaper but misses it, so the pick
    // is Claude Sonnet 5.5 (88.6), same provider, at a quarter of Fable's price. The old engine picked Terra.
    const result = analyzeLine(makeLine({ modelId: "anthropic/claude-fable-5.2", task: "code" }), TODAY);
    expect(result.minimumScore).toBeCloseTo(83.2, 9);
    expect(result.chosenModelId).toBe("anthropic/claude-sonnet-5.5");
  });

  it("sets the good-enough bar from today's model, so stronger teams get stronger picks", () => {
    // Same task and bar, different starting points: the bar follows the model the team chose.
    const fromAstra = minimumScore("code", "good-enough", "openai/gpt-6.3-astra");
    const fromSol = minimumScore("code", "good-enough", "openai/gpt-6.2-sol");
    expect(fromAstra).toBeCloseTo(scoreOf("openai/gpt-6.3-astra", "code")! - GOOD_ENOUGH_MAX_DROP, 9);
    expect(fromSol).toBeCloseTo(bestScore("code") - 15, 9);
    expect(fromAstra).toBeGreaterThan(fromSol);

    const picks = ["openai/gpt-6.3-astra", "openai/gpt-6.2-sol", "anthropic/claude-haiku-5.5"].map(
      (modelId) => analyzeLine(makeLine({ modelId, task: "code" }), TODAY).chosenModelId,
    );
    expect(new Set(picks).size).toBe(3);
  });

  const planned = (id: string, cost: number, score: number, switching = 0): Planned => ({
    model: getModel(id),
    plan: { steps: { afterModel: cost, afterRouting: cost, afterCaching: cost, afterWait: cost, withMeterline: cost * 0.8 } },
    score,
    meetsBar: true,
    effectiveCost: cost + switching,
  });

  it("only moves to another provider when it saves clearly more than staying", () => {
    // Today's bill is $1,000, so a new provider carries a $100 switching allowance when choosing.
    const today = planned("anthropic/claude-opus-5.5", 1_000, 93);
    const sonnet = planned("anthropic/claude-sonnet-5.5", 400, 88);
    const smallSaving = planned("openai/gpt-6.1-terra", 350, 85, SWITCH_COST_SHARE * 1_000);
    const bigSaving = planned("openai/gpt-6.1-terra", 200, 85, SWITCH_COST_SHARE * 1_000);
    expect(choose([today, sonnet, smallSaving], { quality: "good-enough" }, today).model.id).toBe("anthropic/claude-sonnet-5.5");
    expect(choose([today, sonnet, bigSaving], { quality: "good-enough" }, today).model.id).toBe("openai/gpt-6.1-terra");
  });

  it("pays a little more for a clearly better model, except when the user asked for the cheapest", () => {
    const today = planned("anthropic/claude-opus-5.5", 1_000, 93);
    const cheap = planned("anthropic/claude-haiku-5.5", 100, 70);
    const close = planned("anthropic/claude-sonnet-5.5", 100 * (1 + QUALITY_STEP_UP_SHARE) - 1, 88);
    const far = planned("anthropic/claude-fable-5.2", 100 * (1 + QUALITY_STEP_UP_SHARE) + 1, 92);
    expect(choose([cheap, close, far], { quality: "good-enough" }, today).model.id).toBe("anthropic/claude-sonnet-5.5");
    expect(choose([cheap, close, far], { quality: "cheapest" }, today).model.id).toBe("anthropic/claude-haiku-5.5");
  });

  it("stays with the current provider when asked to", () => {
    const line = makeLine({ modelId: "anthropic/claude-fable-5.2", task: "code", keepProvider: true });
    expect(getModel(analyzeLine(line, TODAY).chosenModelId).provider).toBe("anthropic");
  });

  it("never recommends a more expensive model", () => {
    // Already on the cheapest model allowed for classification: nothing to switch to.
    const line = makeLine({ modelId: "anthropic/claude-haiku-5.5", task: "classification", quality: "cheapest" });
    const result = analyzeLine(line, TODAY);
    expect(result.steps.afterModel).toBeLessThanOrEqual(result.steps.current);
    expect(result.savings.model).toBeGreaterThanOrEqual(0);
  });
});

describe("model comparison", () => {
  const lines = [
    makeLine({ modelId: "anthropic/claude-opus-5.5", inputTokens: 6_000, prefixShare: 0.8, waitShare: 0.5 }),
    makeLine({ modelId: "openai/gpt-6.3-astra", task: "code", quality: "frontier", allowRouting: true }),
    makeLine({ modelId: "google/gemini-4-carbon", task: "rag", quality: "cheapest", prefixShare: 0.9, inputTokens: 9_000 }),
    makeLine({ modelId: "anthropic/claude-fable-5.2", task: "summarisation", requestsPerMonth: 900, inputTokens: 40_000, outputTokens: 10_000 }),
  ];

  it("includes the pick at the cost the result uses, lists options cheapest first, and never the same model twice", () => {
    for (const line of lines) {
      const result = analyzeLine(line, TODAY);
      const pick = result.options.filter((o) => o.isRecommended);
      expect(pick).toHaveLength(1);
      expect(pick[0].modelId).toBe(result.chosenModelId);
      expect(pick[0].monthlyCost).toBeCloseTo(result.steps.afterWait, 9);
      const costs = result.options.map((o) => o.monthlyCost);
      expect(costs).toEqual([...costs].sort((a, b) => a - b));
      expect(new Set(result.options.map((o) => o.modelId)).size).toBe(result.options.length);
      expect(result.options.length).toBeLessThanOrEqual(3);
    }
  });

  it("offers real alternatives: a cheaper option only ever comes with a lower score", () => {
    // The pick is best value, so an option can be cheaper, but then it must score lower (or miss the bar).
    for (const line of lines) {
      const result = analyzeLine(line, TODAY);
      const pick = result.options.find((o) => o.isRecommended)!;
      for (const option of result.options.slice(1)) {
        if (option.monthlyCost < pick.monthlyCost - 1e-9 && option.meetsBar && getModel(option.modelId).provider === getModel(pick.modelId).provider) {
          expect(option.score!).toBeLessThan(pick.score!);
        }
      }
    }
  });

  it("can show a cheaper model just under the bar, but never picks it", () => {
    // GPT-6.2 Sol on code, good enough: the bar is 83.2 and nothing cheaper meets it, so Sol stays.
    // GPT-6.1 Terra scores 82.9, so it is shown, marked as below the bar.
    const result = analyzeLine(makeLine({ modelId: "openai/gpt-6.2-sol", task: "code" }), TODAY);
    expect(result.chosenModelId).toBe("openai/gpt-6.2-sol");
    const nearMiss = result.options.find((o) => o.role === "near-miss");
    expect(nearMiss?.modelId).toBe("openai/gpt-6.1-terra");
    expect(nearMiss?.meetsBar).toBe(false);
    expect(nearMiss?.isRecommended).toBe(false);
    expect(nearMiss!.score!).toBeGreaterThanOrEqual(result.minimumScore - NEAR_MISS_POINTS);
    expect(nearMiss?.tradeOff).toContain("Just below the bar");
  });
});

describe("never costs more than staying", () => {
  it("never recommends a plan that costs more than staying on the current model with the cheaper settings", () => {
    const shapes: Partial<WorkloadLine>[] = [
      { requestsPerMonth: 60_000, inputTokens: 3_000, outputTokens: 400, prefixShare: 0.7, allowRouting: true },
      { requestsPerMonth: 3_000, inputTokens: 20_000, outputTokens: 2_000, prefixShare: 0.5, alreadyCaching: true, allowRouting: true },
      { requestsPerMonth: 900, inputTokens: 40_000, outputTokens: 10_000, prefixShare: 0.8, waitShare: 0.5 },
      { requestsPerMonth: 200_000, inputTokens: 600, outputTokens: 20, waitShare: 1 },
    ];
    for (const shape of shapes) {
      for (const { id: modelId } of MODELS) {
        for (const task of TASK_TYPES) {
          for (const quality of QUALITY_REQUIREMENTS) {
            const line = makeLine({ ...shape, modelId, task, quality });
            const result = analyzeLine(line, "2026-12-19");
            const staying = planFor(line, getModel(modelId), "2026-12-19").steps.afterWait;
            expect(result.steps.afterWait).toBeLessThanOrEqual(staying + 1e-9);
          }
        }
      }
    }
  });

  it("keeps a model below the user's bar when everything that meets the bar costs more than staying", () => {
    // GPT-6.2 Sol scores 60.6 for chat, under the "good enough" bar of 76. Gemini 4 Hydrogen (81) meets it, but its
    // 2,100-token repeated prefix is under Gemini's 4,096-token cache minimum, so it costs $349 a month against $307
    // for Sol with caching on. We keep Sol, say why, and show Hydrogen as the dearer way to meet the bar.
    const line = makeLine({ modelId: "openai/gpt-6.2-sol", task: "chat", requestsPerMonth: 60_000, inputTokens: 3_000, outputTokens: 400, prefixShare: 0.7, allowRouting: true });
    const result = analyzeLine(line, "2026-12-19");
    expect(result.chosenModelId).toBe("openai/gpt-6.2-sol");
    expect(result.reason).toContain("costs as much as or more than staying on GPT-6.2 Sol");
    const hydrogen = result.options.find((o) => o.modelId === "google/gemini-4-hydrogen");
    expect(hydrogen?.monthlyCost).toBeGreaterThan(result.steps.afterWait);
    expect(hydrogen?.tradeOff).toContain("costs more than staying");
  });
});

describe("quality scores", () => {
  it("are weighted averages of each task's own sources, and only exist with enough evidence", () => {
    for (const model of Object.keys(EVIDENCE)) {
      for (const task of TASK_TYPES) {
        const scored = taskScore(model, task);
        if (!scored) continue;
        const weight = scored.parts.reduce((total, p) => total + p.weight, 0);
        expect(weight).toBeGreaterThanOrEqual(MIN_COVERAGE - 1e-9);
        const average = scored.parts.reduce((total, p) => total + p.weight * p.score, 0) / weight;
        expect(scored.score).toBeCloseTo(average, 1);
        for (const part of scored.parts) expect(TASK_WEIGHTS[task][part.source]).toBe(part.weight);
      }
    }
  });

  it("leaves a model unrated instead of guessing when the sources have no results for it", () => {
    // Ministral 3 (3B) appears on none of the human-vote boards and scores near zero on the tests it took.
    expect(scoreOf("mistral/ministral-3-3b", "code")).toBeNull();
    expect(tierOf("mistral/ministral-3-3b", "classification")).toBeNull();
  });

  it("rate different models best for different tasks", () => {
    const leaders = new Set(TASK_TYPES.map((task) => Object.keys(EVIDENCE).find((id) => scoreOf(id, task) === bestScore(task))));
    expect(leaders.size).toBeGreaterThan(1);
  });
});

describe("caching lever", () => {
  it("does nothing when the repeated prefix is shorter than the provider's minimum", () => {
    // Gemini caches only prompts of 4,096+ tokens. A 2,000-token prefix cannot be cached.
    const prices = pricesOn(getModel("google/gemini-4-hydrogen"), TODAY);
    const short = makeLine({ inputTokens: 2_500, prefixShare: 0.8 });
    const long = makeLine({ inputTokens: 6_000, prefixShare: 0.8 });
    const base = (line: WorkloadLine) => (line.requestsPerMonth * (line.inputTokens * 1.5 + line.outputTokens * 7.5)) / 1e6;

    expect(costWithCaching(short, short.requestsPerMonth, prices)).toBeCloseTo(base(short), 6);
    expect(costWithCaching(long, long.requestsPerMonth, prices)).toBeLessThan(base(long));
  });

  it("is worked out on the recommended model, not the one being replaced", () => {
    const line = makeLine({ modelId: "anthropic/claude-fable-5.2", task: "code", inputTokens: 8_000, prefixShare: 0.75 });
    const result = analyzeLine(line, TODAY);
    const chosen = getModel(result.chosenModelId);
    const replaced = getModel(line.modelId);
    expect(chosen.id).not.toBe(replaced.id);

    const onChosen = costWithCaching(line, line.requestsPerMonth, pricesOn(chosen, TODAY));
    const onReplaced = costWithCaching(line, line.requestsPerMonth, pricesOn(replaced, TODAY));
    expect(result.steps.afterCaching).toBeCloseTo(onChosen, 6);
    expect(result.steps.afterCaching).not.toBeCloseTo(onReplaced, 2);
  });
});

describe("waiting lever (batch and off-peak)", () => {
  it("halves the cost of waiting requests when batch and cache discounts stack (Anthropic)", () => {
    // Keep the provider so the line stays on Haiku instead of moving to a cheaper Mistral model.
    const line = makeLine({ modelId: "anthropic/claude-haiku-5.5", task: "classification", quality: "cheapest", keepProvider: true, waitShare: 1 });
    const result = analyzeLine(line, TODAY);
    expect(result.chosenModelId).toBe("anthropic/claude-haiku-5.5");
    expect(result.steps.afterWait).toBeCloseTo(result.steps.afterCaching * 0.5, 6);
  });

  it("gives waiting requests only the bigger discount when the provider says they do not stack (Groq)", () => {
    const model = getModel("groq/gpt-oss-120b");
    expect(model.wait?.stacksWithCache).toBe(false);
    const line = makeLine({ modelId: model.id, task: "classification", quality: "cheapest", keepProvider: true, inputTokens: 4_000, prefixShare: 0.9, waitShare: 1 });
    const result = analyzeLine(line, TODAY);
    const normal = result.steps.afterRouting;
    const cached = result.steps.afterCaching;
    expect(result.steps.afterWait).toBeCloseTo(Math.min(normal * 0.5, cached), 6);
  });

  it("moves DeepSeek's waiting requests off-peak instead of to a batch API", () => {
    const model = getModel("deepseek/deepseek-flash");
    // 35 of 168 hours are peak; the rest are half price.
    expect(evenTrafficFactor(model)).toBeCloseTo(35 / 168 + (133 / 168) * 0.5, 9);
    // Off-peak saves the gap between the even-traffic blend and the off-peak price.
    expect(waitDiscount(model)).toBeCloseTo(1 - 0.5 / evenTrafficFactor(model), 9);
  });
});

describe("routing lever", () => {
  it("sends the easy share of requests to the cheapest suitable model from the same provider", () => {
    // For code, Sonnet 5.5 is the cheapest Anthropic model that is "good enough", so the line stays on it.
    // Haiku 5.5 is only Basic for code: not enough for the whole line, but fine for the easy requests.
    const line = makeLine({ modelId: "anthropic/claude-sonnet-5.5", task: "code", keepProvider: true, allowRouting: true });
    const result = analyzeLine(line, TODAY);
    expect(result.chosenModelId).toBe("anthropic/claude-sonnet-5.5");
    expect(result.routedModelId).toBe("anthropic/claude-haiku-5.5");

    const sonnet = pricesOn(getModel("anthropic/claude-sonnet-5.5"), TODAY);
    const haiku = pricesOn(getModel("anthropic/claude-haiku-5.5"), TODAY);
    const perRequest = (p: { input: number; output: number }) => (1_000 * p.input + 200 * p.output) / 1e6;
    const expected =
      line.requestsPerMonth * (1 - ROUTING_EASY_SHARE) * perRequest(sonnet) +
      line.requestsPerMonth * ROUTING_EASY_SHARE * perRequest(haiku);
    expect(result.steps.afterRouting).toBeCloseTo(expected, 6);
  });

  it("never sends a frontier line's easy requests below good enough", () => {
    // Opus 5.5 on code, must stay frontier: easy requests may go to Sonnet 5.5 (passes good enough), never Haiku 5.5.
    const result = analyzeLine(makeLine({ modelId: "anthropic/claude-opus-5.5", task: "code", quality: "frontier", allowRouting: true }), TODAY);
    expect(result.chosenModelId).toBe("anthropic/claude-opus-5.5");
    expect(result.routedModelId).toBe("anthropic/claude-sonnet-5.5");
    for (const task of TASK_TYPES) {
      for (const modelId of ["openai/gpt-6.3-astra", "google/gemini-4-carbon", "anthropic/claude-fable-5.2"]) {
        const r = analyzeLine(makeLine({ modelId, task, quality: "frontier", allowRouting: true }), TODAY);
        if (r.routedModelId) {
          expect(scoreOf(r.routedModelId, task)!).toBeGreaterThanOrEqual(minimumScore(task, "good-enough", modelId) - 1e-9);
          expect(getModel(r.routedModelId).provider).toBe(getModel(r.chosenModelId).provider);
        }
      }
    }
  });

  it("does nothing when the user turns it off", () => {
    const result = analyzeLine(makeLine({ allowRouting: false }), TODAY);
    expect(result.routedModelId).toBeUndefined();
    expect(result.savings.routing).toBe(0);
  });
});

describe("no double counting", () => {
  const lines: WorkloadLine[] = [
    makeLine({ id: "a", modelId: "anthropic/claude-fable-5.2", task: "chat", inputTokens: 6_000, prefixShare: 0.8, waitShare: 0.3, allowRouting: true }),
    makeLine({ id: "b", modelId: "openai/gpt-6.3-astra", task: "classification", quality: "cheapest", requestsPerMonth: 200_000, inputTokens: 600, outputTokens: 20, waitShare: 1 }),
    makeLine({ id: "c", modelId: "google/gemini-4-carbon", task: "code", quality: "frontier", inputTokens: 12_000, outputTokens: 1_500, prefixShare: 0.5, allowRouting: true }),
    makeLine({ id: "d", modelId: "deepseek/deepseek-v4-pro", task: "summarisation", inputTokens: 5_000, outputTokens: 400, prefixShare: 0.2, waitShare: 0.6 }),
  ];

  it("lever savings add up exactly to the total saving, and none is negative", () => {
    for (const line of lines) {
      const { steps, savings } = analyzeLine(line, TODAY);
      const sum = LEVERS.reduce((total, lever) => total + savings[lever], 0);
      expect(sum).toBeCloseTo(steps.current - steps.afterWait, 9);
      for (const lever of LEVERS) expect(savings[lever]).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it("applies Meterline's 20% only to the bill left after the team's own changes", () => {
    const result = analyzeWorkload(lines, TODAY);
    expect(result.meterlineSaving).toBeCloseTo(result.totals.afterWait * 0.2, 9);
    expect(result.monthlySaving).toBeCloseTo(result.totals.current - result.totals.afterWait, 9);
    expect(result.annualSaving).toBeCloseTo(result.monthlySaving * 12, 9);
  });
});

describe("prices that change on a known date", () => {
  it("uses Gemini 3.8 Flash's doubled price from 1 January 2027", () => {
    const flash = getModel("google/gemini-3.8-flash");
    expect(pricesOn(flash, "2026-12-31").input).toBe(0.75);
    expect(pricesOn(flash, "2027-01-01").input).toBe(1.5);
    expect(pricesOn(flash, "2027-01-01").output).toBe(7.5);
  });
});

describe("verdict", () => {
  it("says honestly when there is little to save", () => {
    const tiny = makeLine({ modelId: "anthropic/claude-haiku-5.5", task: "classification", quality: "cheapest", requestsPerMonth: 1_000 });
    expect(analyzeWorkload([tiny], TODAY).verdict).toBe("low");
  });

  it("keeps a cheap model below the user's bar without claiming it meets the bar", () => {
    // Haiku 5.5 is not frontier for code, but every frontier model costs more, so the engine keeps it.
    const line = makeLine({ modelId: "anthropic/claude-haiku-5.5", task: "code", quality: "frontier" });
    const result = analyzeLine(line, TODAY);
    expect(result.chosenModelId).toBe("anthropic/claude-haiku-5.5");
    expect(result.reason).toContain("or more than");
    expect(result.reason).not.toContain("worth a switch");
  });

  it("flags big savings so Meterline can be shown prominently", () => {
    const big = makeLine({ modelId: "anthropic/claude-fable-5.2", task: "classification", quality: "cheapest", requestsPerMonth: 2_000_000 });
    expect(analyzeWorkload([big], TODAY).verdict).toBe("high");
  });
});

describe("quality bar", () => {
  it("never suggests a Basic-rated model, or one more than 10 points below today's, when the user asked for good enough", () => {
    for (const task of TASK_TYPES) {
      for (const modelId of ["anthropic/claude-opus-5.5", "openai/gpt-6.3-astra", "google/gemini-4-carbon"]) {
        const result = analyzeLine(makeLine({ modelId, task, prefixShare: 0.5 }), TODAY);
        expect(["frontier", "strong"]).toContain(tierOf(result.chosenModelId, task));
        expect(scoreOf(result.chosenModelId, task)!).toBeGreaterThanOrEqual(scoreOf(modelId, task)! - GOOD_ENOUGH_MAX_DROP - 1e-9);
      }
    }
  });

  it("only offers frontier-band models when the user must stay frontier", () => {
    for (const task of TASK_TYPES) {
      const result = analyzeLine(makeLine({ modelId: "anthropic/claude-fable-5.2", task, quality: "frontier" }), TODAY);
      if (result.chosenModelId !== "anthropic/claude-fable-5.2") expect(tierOf(result.chosenModelId, task)).toBe("frontier");
    }
  });

  it("warns in the comparison when an option scores below today's model", () => {
    const result = analyzeLine(makeLine({ modelId: "anthropic/claude-opus-5.5", task: "code" }), TODAY);
    const lower = result.options.find((option) => !option.isCurrent && option.score !== null && option.score < scoreOf("anthropic/claude-opus-5.5", "code")!);
    expect(lower?.tradeOff).toContain("test it on real traffic first");
  });
});

describe("caching when traffic comes in bursts, and teams that already cache", () => {
  it("counts a cache write only when the cache has gone cold", () => {
    // TalkMate's Maya: about 1,100 replies a month with a 60-minute cache. Writing once an hour all month
    // would be 720 writes; requests arriving at random find the cache cold far less often.
    // 1,111 × e^(−1,111 / 43,200 minutes × 60) ≈ 237 cold starts in a 30-day month, against 720 the old way.
    expect(cacheWrites(1111, 60)).toBeCloseTo(1111 * Math.exp((-1111 / 43_200) * 60), 6);
    expect(cacheWrites(1111, 60)).toBeLessThan(250);
    // Very low volume: almost every request finds the cache cold.
    expect(cacheWrites(10, 60)).toBeGreaterThan(9.8);
    // Heavy, steady traffic keeps the cache warm, but there is always at least one write.
    expect(cacheWrites(10_000_000, 5)).toBe(1);
  });

  it("puts an existing cache discount in today's bill and counts no caching saving", () => {
    const fresh = analyzeLine(makeLine({ modelId: "deepseek/deepseek-flash", inputTokens: 2588, outputTokens: 103, prefixShare: 0.95 }), TODAY);
    const cached = analyzeLine(makeLine({ modelId: "deepseek/deepseek-flash", inputTokens: 2588, outputTokens: 103, prefixShare: 0.95, alreadyCaching: true }), TODAY);
    expect(cached.steps.current).toBeCloseTo(fresh.steps.afterCaching, 9);
    expect(cached.savings.caching).toBeCloseTo(0, 9);
    for (const lever of LEVERS) expect(cached.savings[lever]).toBeGreaterThanOrEqual(-1e-9);
    const sum = LEVERS.reduce((total, lever) => total + cached.savings[lever], 0);
    expect(sum).toBeCloseTo(cached.steps.current - cached.steps.afterWait, 9);
  });
});
