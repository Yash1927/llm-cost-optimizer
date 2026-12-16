// Types for the price list. Every number here is copied from an official pricing page,
// and every model keeps the URL and the date we checked it.

export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq";

/** Where the model sits in its provider's own lineup (not a quality judgement). */
export type Lineup = "flagship" | "mid" | "small";

/** Prices in US dollars per 1 million tokens. */
export interface TokenPrices {
  input: number;
  output: number;
}

export interface CachePricing {
  /** Price to read a cached prefix, per 1M tokens. */
  read: number;
  /** Price to write a prefix into the cache, per 1M tokens (equals `input` when writes cost nothing extra). */
  write: number;
  /** Prefixes shorter than this are never cached by the provider. */
  minTokens: number;
  /** How long a cached prefix lives without being used. Used to estimate how often it must be rewritten. */
  ttlMinutes: number;
}

/**
 * The discount for requests that can wait up to 24 hours.
 * Most providers sell this as a batch API; DeepSeek instead charges less outside peak hours.
 */
export interface WaitDiscount {
  kind: "batch" | "off-peak";
  /** Fraction taken off the normal price, e.g. 0.5 for half price. */
  discount: number;
  /** True only when the provider says batch and cache discounts can be combined. */
  stacksWithCache: boolean;
}

/** DeepSeek charges full price only in some hours of the week and half price the rest of the time. */
export interface PeakPricing {
  /** Share of the week that is peak time, e.g. 35 of 168 hours. */
  peakShareOfWeek: number;
  /** Off-peak price as a fraction of the peak price. */
  offPeakFactor: number;
}

/** A price change the provider has already announced, with the day it starts. */
export interface ScheduledChange {
  effectiveFrom: string; // YYYY-MM-DD
  prices?: Partial<TokenPrices>;
  cache?: Partial<CachePricing>;
  note: string;
}

export interface Source {
  url: string;
  checkedOn: string; // YYYY-MM-DD
}

export interface ModelEntry {
  /** Our stable id, e.g. "openai/gpt-6.2-sol". */
  id: string;
  provider: ProviderId;
  /** Name people recognise, e.g. "GPT-6.2 Sol". */
  name: string;
  /** The exact model name you pass to the provider's API. */
  apiModel: string;
  lineup: Lineup;
  /** Normal (peak, for DeepSeek) price per 1M tokens. */
  prices: TokenPrices;
  cache?: CachePricing;
  wait?: WaitDiscount;
  peak?: PeakPricing;
  schedule?: ScheduledChange[];
  /** Pricing page for `prices`, plus any extra pages used for caching or batch rules. */
  sources: { prices: Source; cache?: Source; wait?: Source };
  /** Anything a reader should know about how we read the provider's page. */
  notes?: string[];
}
