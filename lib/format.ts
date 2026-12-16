// Number formatting and parsing for everything people read or type.

const wholeDollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** $12,400 for big amounts, $12.40 under $100 so small bills still show something real. */
export function usd(amount: number): string {
  const rounded = Math.abs(amount) < 0.005 ? 0 : amount;
  return Math.abs(rounded) >= 100 ? wholeDollars.format(rounded) : cents.format(rounded);
}

const twoDecimals = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Receipt style, always with cents: $12,400.00. */
export function receipt(amount: number): string {
  return `$${twoDecimals.format(Math.abs(amount) < 0.005 ? 0 : amount)}`;
}

/** Model prices per 1M tokens keep every digit the provider publishes: $0.125, $4. */
export function pricePerMillion(amount: number): string {
  return `$${amount}`;
}

export function whole(n: number): string {
  return count.format(n);
}

/** 1.2M, 300K: for labels where the exact number is shown elsewhere. */
export function short(n: number): string {
  return compact.format(n);
}

export function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/**
 * Reads what people type into a number box: "1,000,000", "250k", "1.5m", "2 000".
 * Returns null when it is not a number.
 */
export function parseAmount(text: string): number | null {
  const cleaned = text.trim().toLowerCase().replace(/[,_\s]/g, "");
  const match = /^(\d+(?:\.\d+)?)([kmb]?)$/.exec(cleaned);
  if (!match) return null;
  const multiplier = { "": 1, k: 1e3, m: 1e6, b: 1e9 }[match[2] as "" | "k" | "m" | "b"];
  return Math.round(Number(match[1]) * multiplier);
}
