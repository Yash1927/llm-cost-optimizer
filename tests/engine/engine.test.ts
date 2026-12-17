import { describe, expect, it } from "vitest";
import { getModel } from "../../lib/catalog/models";
import { TASK_TYPES } from "../../lib/catalog/tasks";
import { tierOf } from "../../lib/catalog/tiers";
import { analyzeLine, analyzeWorkload } from "../../lib/engine/analyze";
import { ROUTING_EASY_SHARE } from "../../lib/engine/constants";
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
  it("picks the cheapest model whose tier meets the requirement for the task", () => {
    // Code, "good enough" allows Frontier or Strong. For 1,000 in / 200 out, GPT-6.1 Terra
    // (Strong for code, $1 / $5) is cheapest: $0.002 per request vs $0.003+ for the rest.
    const result = analyzeLine(makeLine({ modelId: "anthropic/claude-fable-5.2", task: "code" }), TODAY);
    expect(result.chosenModelId).toBe("openai/gpt-6.1-terra");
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
  it("never lists a cheaper option than the one it recommends", () => {
    const lines = [
      makeLine({ modelId: "anthropic/claude-opus-5.5", inputTokens: 6_000, prefixShare: 0.8, waitShare: 0.5 }),
      makeLine({ modelId: "openai/gpt-6.3-astra", task: "code", quality: "frontier", allowRouting: true }),
      makeLine({ modelId: "google/gemini-4-carbon", task: "rag", quality: "cheapest", prefixShare: 0.9, inputTokens: 9_000 }),
    ];
    for (const line of lines) {
      const result = analyzeLine(line, TODAY);
      const recommended = result.options.find((o) => o.isRecommended);
      expect(recommended?.modelId).toBe(result.chosenModelId);
      expect(recommended?.monthlyCost).toBeCloseTo(result.steps.afterWait, 9);
      for (const option of result.options) expect(option.monthlyCost).toBeGreaterThanOrEqual(result.steps.afterWait - 1e-9);
    }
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
  it("sends the easy share of requests to the cheapest suitable model", () => {
    // For code, Sonnet 5.5 is the cheapest Anthropic model that is "good enough" (Strong), so the line stays on it.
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
    expect(result.reason).toContain("costs more than");
    expect(result.reason).not.toContain("already the cheapest");
  });

  it("flags big savings so Meterline can be shown prominently", () => {
    const big = makeLine({ modelId: "anthropic/claude-fable-5.2", task: "classification", quality: "cheapest", requestsPerMonth: 2_000_000 });
    expect(analyzeWorkload([big], TODAY).verdict).toBe("high");
  });
});

describe("quality bar", () => {
  it("never suggests a Basic-rated model when the user asked for good enough", () => {
    for (const task of TASK_TYPES) {
      const result = analyzeLine(makeLine({ modelId: "anthropic/claude-opus-5.5", task, prefixShare: 0.5 }), TODAY);
      expect(["frontier", "strong"]).toContain(tierOf(result.chosenModelId, task));
    }
  });

  it("warns in the comparison when an option is rated below today's model", () => {
    const result = analyzeLine(makeLine({ modelId: "anthropic/claude-opus-5.5", task: "chat" }), TODAY);
    const lower = result.options.find((option) => option.tier === "strong");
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
