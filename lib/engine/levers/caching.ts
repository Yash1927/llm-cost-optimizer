// Lever 3: cache the part of the prompt that repeats on every request.

import { MINUTES_PER_MONTH, TOKENS_PER_MILLION } from "../constants";
import type { ResolvedPrices } from "../prices";
import type { WorkloadLine } from "../types";
import { baseCost } from "./base";

/**
 * How many requests a month find the cache cold and have to write the prefix again.
 *
 * Providers keep a cached prefix alive for `ttlMinutes` after it was last used, so a request only pays
 * for a write when the request before it came more than `ttlMinutes` earlier. With requests arriving at
 * random through the month (rate λ per minute), that chance is e^(−λ × ttl). Real traffic is burstier
 * still (a chat is several replies in a row, then quiet), which only makes warm hits more likely, so this
 * leans towards more writes, not fewer. There is always at least one write.
 *
 * The first version assumed one write per cache lifetime all month (720 a month for a 60-minute cache),
 * which priced TalkMate's Maya, whose calls come in bursts, at 2.8× her real bill.
 */
export function cacheWrites(requests: number, ttlMinutes: number): number {
  if (requests <= 0) return 0;
  const perMinute = requests / MINUTES_PER_MONTH;
  return Math.min(requests, Math.max(1, requests * Math.exp(-perMinute * ttlMinutes)));
}

/**
 * Monthly cost of a slice with prompt caching, or the normal cost if caching would not help.
 * Writes can cost more than normal input (1.25x on some providers), so at very low volumes caching can
 * lose money; in that case we leave it off.
 */
export function costWithCaching(line: WorkloadLine, requests: number, prices: ResolvedPrices): number {
  const normal = baseCost(line, requests, prices);
  const cache = prices.cache;
  const prefixTokens = line.prefixShare * line.inputTokens;

  if (!cache || requests <= 0 || prefixTokens <= 0 || prefixTokens < cache.minTokens) return normal;

  const writes = cacheWrites(requests, cache.ttlMinutes);
  const reads = requests - writes;
  const prefixCost = writes * prefixTokens * cache.write + reads * prefixTokens * cache.read;
  const restOfInput = requests * (line.inputTokens - prefixTokens) * prices.input;
  const output = requests * line.outputTokens * prices.output;

  const cached = (prefixCost + restOfInput + output) / TOKENS_PER_MILLION;
  return Math.min(cached, normal);
}
