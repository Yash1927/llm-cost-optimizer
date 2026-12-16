import type { CachePricing, ModelEntry, TokenPrices } from "../catalog/types";

/** The prices a model has on a given day, after any announced change, for traffic spread evenly over the week. */
export interface ResolvedPrices extends TokenPrices {
  cache?: CachePricing;
}

/**
 * For providers that charge less off-peak (DeepSeek), traffic spread evenly over the week pays a blend:
 * peak price for the peak share of hours, off-peak price for the rest. Everyone else pays the list price.
 */
export function evenTrafficFactor(model: ModelEntry): number {
  if (!model.peak) return 1;
  const { peakShareOfWeek, offPeakFactor } = model.peak;
  return peakShareOfWeek + (1 - peakShareOfWeek) * offPeakFactor;
}

/** Apply any price change that has started by `asOf` (YYYY-MM-DD). */
export function pricesOn(model: ModelEntry, asOf: string): ResolvedPrices {
  let prices: TokenPrices = { ...model.prices };
  let cache: CachePricing | undefined = model.cache ? { ...model.cache } : undefined;

  const started = (model.schedule ?? [])
    .filter((change) => change.effectiveFrom <= asOf)
    .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));

  for (const change of started) {
    prices = { ...prices, ...change.prices };
    if (cache && change.cache) cache = { ...cache, ...change.cache };
  }

  const factor = evenTrafficFactor(model);
  return {
    input: prices.input * factor,
    output: prices.output * factor,
    cache: cache && { ...cache, read: cache.read * factor, write: cache.write * factor },
  };
}
