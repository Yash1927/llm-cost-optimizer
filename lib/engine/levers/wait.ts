// Lever 4: requests that can wait up to 24 hours pay the batch price (or DeepSeek's off-peak price).

import type { ModelEntry } from "../../catalog/types";
import { evenTrafficFactor } from "../prices";
import type { WorkloadLine } from "../types";

/**
 * How much cheaper a waiting request is than a normal one on this model.
 * Batch: the provider's discount on the list price.
 * Off-peak (DeepSeek): normal traffic already pays a peak/off-peak blend, so moving to off-peak
 * saves the gap between that blend and the off-peak price.
 */
export function waitDiscount(model: ModelEntry): number {
  const wait = model.wait;
  if (!wait) return 0;
  if (wait.kind === "batch") return wait.discount;
  return 1 - (1 - wait.discount) / evenTrafficFactor(model);
}

/**
 * Monthly cost of a slice once the waiting share moves to the discounted price.
 * `normal` is the slice cost without caching, `cached` the cost with caching.
 * When the provider does not say the two discounts combine, each waiting request keeps
 * whichever single discount is bigger.
 */
export function costWithWaiting(
  line: WorkloadLine,
  model: ModelEntry,
  normal: number,
  cached: number,
): number {
  const discount = waitDiscount(model);
  if (discount <= 0 || line.waitShare <= 0) return cached;

  const stacks = model.wait?.stacksWithCache ?? false;
  const waitingCost = stacks
    ? cached * (1 - discount)
    : Math.min(normal * (1 - discount), cached);

  return (1 - line.waitShare) * cached + line.waitShare * waitingCost;
}
