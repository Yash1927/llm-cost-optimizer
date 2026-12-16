import { describe, expect, it } from "vitest";
import { parseAmount, usd } from "../../lib/format";
import { EXAMPLE_WORKLOAD, TASK_DEFAULTS, newLine, withTask } from "../../lib/workload/defaults";
import { workloadLineSchema, workloadSchema } from "../../lib/workload/schema";

describe("number input", () => {
  it("reads the ways people type big numbers", () => {
    expect(parseAmount("1,000,000")).toBe(1_000_000);
    expect(parseAmount("250k")).toBe(250_000);
    expect(parseAmount("1.5m")).toBe(1_500_000);
    expect(parseAmount(" 2 000 ")).toBe(2_000);
    expect(parseAmount("3B")).toBe(3_000_000_000);
  });

  it("rejects anything that is not a plain positive number", () => {
    for (const text of ["", "abc", "-5", "1e6", "12k5", "$100"]) expect(parseAmount(text)).toBeNull();
  });

  it("shows cents only for small amounts", () => {
    expect(usd(12_400.4)).toBe("$12,400");
    expect(usd(3.3)).toBe("$3.30");
    expect(usd(0.001)).toBe("$0.00");
  });
});

describe("task defaults", () => {
  it("updates token sizes when the person has not typed their own", () => {
    const line = withTask(newLine("a"), "agentic");
    expect(line.inputTokens).toBe(TASK_DEFAULTS.agentic.inputTokens);
    expect(line.outputTokens).toBe(TASK_DEFAULTS.agentic.outputTokens);
  });

  it("never overwrites numbers the person typed", () => {
    const typed = { ...newLine("a"), inputTokens: 1234 };
    const line = withTask(typed, "code");
    expect(line.task).toBe("code");
    expect(line.inputTokens).toBe(1234);
  });
});

describe("workload schema (guards saved data, and later LLM output and API input)", () => {
  it("accepts the example workload", () => {
    expect(workloadSchema.safeParse(EXAMPLE_WORKLOAD).success).toBe(true);
  });

  it("rejects unknown models, shares outside 0-100% and oversized prompts", () => {
    const base = newLine("a");
    expect(workloadLineSchema.safeParse({ ...base, modelId: "openai/gpt-404" }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...base, prefixShare: 1.5 }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...base, inputTokens: 500_000 }).success).toBe(false);
    expect(workloadLineSchema.safeParse({ ...base, requestsPerMonth: 0 }).success).toBe(false);
  });

  it("rejects an empty workload and more than ten lines", () => {
    expect(workloadSchema.safeParse([]).success).toBe(false);
    const eleven = Array.from({ length: 11 }, (_, i) => newLine(`line-${i}`));
    expect(workloadSchema.safeParse(eleven).success).toBe(false);
  });
});
