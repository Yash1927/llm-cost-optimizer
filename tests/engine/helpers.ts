import type { WorkloadLine } from "../../lib/engine/types";

/** A plain line with nothing to cache, nothing waiting and no routing. Override what a test needs. */
export function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 10_000,
    inputTokens: 1_000,
    outputTokens: 200,
    task: "chat",
    quality: "good-enough",
    prefixShare: 0,
    waitShare: 0,
    alreadyCaching: false,
    keepProvider: false,
    allowRouting: false,
    ...overrides,
  };
}

/** A date before any announced price change, so tests use the prices listed today. */
export const TODAY = "2026-12-17";
