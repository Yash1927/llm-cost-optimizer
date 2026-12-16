// Lever 3: cache the part of the prompt that repeats on every request.

import { MINUTES_PER_MONTH, TOKENS_PER_MILLION } from "../constants";
import type { ResolvedPrices } from "../prices";
import type { WorkloadLine } from "../types";
import { baseCost } from "./base";

/**
 * Monthly cost of a slice with prompt caching, or the normal cost if caching would not help.
 *
 * Assumption: traffic is spread evenly, so the cached prefix is written once per cache lifetime
 * and read by every other request. Writes can cost more than normal input (1.25x on some providers),
 * so for very low volumes caching can lose money; in that case we leave it off.
 */
export function costWithCaching(line: WorkloadLine, requests: number, prices: ResolvedPrices): number {
  const normal = baseCost(line, requests, prices);
  const cache = prices.cache;
  const prefixTokens = line.prefixShare * line.inputTokens;

  if (!cache || requests <= 0 || prefixTokens <= 0 || prefixTokens < cache.minTokens) return normal;

  const writes = Math.min(requests, MINUTES_PER_MONTH / cache.ttlMinutes);
  const reads = requests - writes;
  const prefixCost = writes * prefixTokens * cache.write + reads * prefixTokens * cache.read;
  const restOfInput = requests * (line.inputTokens - prefixTokens) * prices.input;
  const output = requests * line.outputTokens * prices.output;

  const cached = (prefixCost + restOfInput + output) / TOKENS_PER_MILLION;
  return Math.min(cached, normal);
}
