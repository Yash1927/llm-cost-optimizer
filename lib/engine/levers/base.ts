import { TOKENS_PER_MILLION } from "../constants";
import type { ResolvedPrices } from "../prices";
import type { WorkloadLine } from "../types";

/** Monthly cost of `requests` requests with every token at the normal price (no caching, no discounts). */
export function baseCost(line: WorkloadLine, requests: number, prices: ResolvedPrices): number {
  const perRequest = line.inputTokens * prices.input + line.outputTokens * prices.output;
  return (requests * perRequest) / TOKENS_PER_MILLION;
}
