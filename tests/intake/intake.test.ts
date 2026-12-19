import { describe, expect, it } from "vitest";
import { MemoryCounterStore } from "../../lib/guards/store";
import { checkRateLimit, INTAKE_LIMITS, reserveSpend } from "../../lib/guards/limits";
import { HARD_DAILY_CAP_USD, llmConfigFromEnv, type LlmConfig } from "../../lib/intake/llm";
import { extractionSchema, toWorkload } from "../../lib/intake/schema";
import { runIntake, type IntakeDeps } from "../../lib/intake/service";
import { workloadSchema } from "../../lib/workload/schema";

const CONFIG: LlmConfig = { baseUrl: "https://llm.test/v1", apiKey: "test", model: "test-model", priceInputPerM: 1, priceOutputPerM: 5, dailyCapUsd: 2 };
const TEXT = "We run a support bot on GPT-4-class models, about 40k chats a month, and a nightly job that tags 200k tickets.";

const GOOD_LINE = {
  label: "Support bot",
  modelId: "openai/gpt-6.3-astra",
  task: "chat",
  requestsPerMonth: 40000,
  inputTokens: 3000,
  outputTokens: null,
  quality: null,
  prefixShare: 0.7,
  waitShare: 0,
  inferred: ["modelId", "inputTokens", "prefixShare"],
};

/** A fake chat API that answers with `content` as the model's message. */
function fakeFetch(content: string, init: { status?: number; delayMs?: number } = {}): typeof fetch {
  return (async (_url: string, options?: RequestInit) => {
    if (init.delayMs) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, init.delayMs);
        options?.signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(Object.assign(new Error("aborted"), { name: "TimeoutError" }));
        });
      });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content } }], usage: { prompt_tokens: 1200, completion_tokens: 150 } }), {
      status: init.status ?? 200,
    });
  }) as unknown as typeof fetch;
}

let counter = 0;
const deps = (overrides: Partial<IntakeDeps> = {}): IntakeDeps => ({
  config: CONFIG,
  store: new MemoryCounterStore(),
  ipSalt: "salt",
  makeId: () => `line-${++counter}`,
  ...overrides,
});

describe("LLM output validation", () => {
  it("turns a valid answer into form lines, filling gaps with marked defaults", async () => {
    const outcome = await runIntake(TEXT, "1.2.3.4", deps({ fetchImpl: fakeFetch(JSON.stringify({ lines: [GOOD_LINE] })) }));
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const [line] = outcome.result.lines;
    expect(workloadSchema.safeParse(outcome.result.lines).success).toBe(true);
    expect(line.requestsPerMonth).toBe(40000);
    // outputTokens and quality were null, so defaults were used and marked as estimates.
    expect(outcome.result.inferred[line.id]).toEqual(["modelId", "inputTokens", "outputTokens", "quality", "prefixShare"]);
  });

  it("rejects an answer that is not JSON and falls back to the form", async () => {
    const outcome = await runIntake(TEXT, "1.2.3.4", deps({ fetchImpl: fakeFetch("Sure! Here are your workloads: ...") }));
    expect(outcome).toMatchObject({ ok: false, code: "invalid_output", status: 422 });
  });

  it("rejects unknown tasks and empty answers", () => {
    expect(extractionSchema.safeParse({ lines: [{ ...GOOD_LINE, task: "translation" }] }).success).toBe(false);
    expect(extractionSchema.safeParse({ lines: [] }).success).toBe(false);
  });

  it("turns a model we do not price or an impossible number into a marked default, not a failed answer", () => {
    // Real failure: one slightly wrong field threw away an otherwise good answer.
    const bad = { ...GOOD_LINE, modelId: "openai/gpt-4o", prefixShare: 1.4, requestsPerMonth: -5, outputTokens: "varies" };
    const parsed = extractionSchema.parse({ lines: [bad] });
    expect(parsed.lines[0]).toMatchObject({ modelId: null, prefixShare: null, requestsPerMonth: null, outputTokens: null });

    const { lines, inferred } = toWorkload(parsed, () => "x");
    expect(workloadSchema.safeParse(lines).success).toBe(true);
    expect(inferred.x).toEqual(expect.arrayContaining(["modelId", "prefixShare", "requestsPerMonth", "outputTokens"]));
  });

  it("turns a monthly token total into a request count and marks it as an estimate", () => {
    const parsed = extractionSchema.parse({
      lines: [{ ...GOOD_LINE, requestsPerMonth: null, inputTokens: 40_000, outputTokens: 10_000, totalTokensPerMonth: 1_500_000 }],
    });
    const { lines, inferred } = toWorkload(parsed, () => "x");
    expect(lines[0].requestsPerMonth).toBe(30); // 1.5M / (40k + 10k)
    expect(inferred.x).toContain("requestsPerMonth");
  });

  it("keeps a request count the visitor gave even when a token total is also given", () => {
    // Real failure: "50k tokens daily ... 1 request daily" came out as 37 requests a month instead of 30.
    const parsed = extractionSchema.parse({
      lines: [{ ...GOOD_LINE, requestsPerMonth: 30, inputTokens: 50_000, outputTokens: 800, totalTokensPerMonth: 1_500_000 }],
    });
    expect(toWorkload(parsed, () => "x").lines[0].requestsPerMonth).toBe(30);
  });

  it("accepts numbers written as strings and rounds counts", () => {
    const parsed = extractionSchema.parse({ lines: [{ ...GOOD_LINE, requestsPerMonth: "40000", inputTokens: 2999.6 }] });
    expect(parsed.lines[0].requestsPerMonth).toBe(40000);
    expect(parsed.lines[0].inputTokens).toBe(3000);
    expect(toWorkload(parsed, () => "x").lines[0].inputTokens).toBe(3000);
  });

  it("drops unknown names from the estimated-fields list instead of rejecting a good answer", () => {
    // Real failure from testing intake v1 with gpt-4o-mini: the model listed a field we don't track, and the whole answer was thrown away.
    const parsed = extractionSchema.parse({ lines: [{ ...GOOD_LINE, inferred: ["label", "inputTokens", "confidence"] }] });
    expect(parsed.lines[0].inferred).toEqual(["inputTokens"]);
  });

  it("reports a timeout instead of hanging", async () => {
    const outcome = await runIntake(TEXT, "1.2.3.4", deps({ fetchImpl: fakeFetch("{}", { delayMs: 60_000 }), config: { ...CONFIG } }));
    expect(outcome).toMatchObject({ ok: false, code: "timeout" });
  }, 15_000);
});

describe("guards", () => {
  it("works with the AI switched off", async () => {
    expect(llmConfigFromEnv({})).toBeNull();
    expect(await runIntake(TEXT, "1.2.3.4", deps({ config: null }))).toMatchObject({ ok: false, code: "ai_off" });
  });

  it("fails closed: if the rate limit or budget cannot be checked, the model is never called", async () => {
    let called = false;
    const brokenStore = { add: async () => Promise.reject(new Error("database unreachable")) };
    const spyFetch = (async () => {
      called = true;
      return new Response("{}");
    }) as unknown as typeof fetch;
    expect(await runIntake(TEXT, "1.2.3.4", deps({ store: brokenStore, fetchImpl: spyFetch }))).toMatchObject({ ok: false, code: "upstream" });
    expect(called).toBe(false);
  });

  it("rejects descriptions that are too short or too long", async () => {
    expect(await runIntake("hi", "1.2.3.4", deps())).toMatchObject({ code: "bad_input" });
    expect(await runIntake("x".repeat(2001), "1.2.3.4", deps())).toMatchObject({ code: "bad_input" });
  });

  it("rate-limits one visitor after 5 calls in 10 minutes", async () => {
    const store = new MemoryCounterStore(() => 0);
    for (let i = 0; i < INTAKE_LIMITS.perTenMinutes; i++) expect((await checkRateLimit(store, "intake", "ip", INTAKE_LIMITS, 0)).allowed).toBe(true);
    expect((await checkRateLimit(store, "intake", "ip", INTAKE_LIMITS, 0)).allowed).toBe(false);
    expect((await checkRateLimit(store, "intake", "other-ip", INTAKE_LIMITS, 0)).allowed).toBe(true);
  });

  it("stops calling the model once the daily spend cap would be passed, and never allows more than $5", async () => {
    const store = new MemoryCounterStore(() => 0);
    expect(await reserveSpend(store, 1.5, 2, 0)).toBe(true);
    expect(await reserveSpend(store, 1, 2, 0)).toBe(false);
    expect(llmConfigFromEnv({ LLM_API_KEY: "k", LLM_MODEL: "m", LLM_DAILY_CAP_USD: "50" })?.dailyCapUsd).toBe(HARD_DAILY_CAP_USD);
  });
});
