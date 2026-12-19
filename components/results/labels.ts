// Plain-English names for the engine's levers, shared by the chart and the line breakdown.

import { ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import type { Lever, OptionRole } from "@/lib/engine/types";
import { percent } from "@/lib/format";

export const LEVER_LABELS: Record<Lever, string> = {
  model: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  wait: "Batch / off-peak",
};

export const LEVER_NOTES: Record<Lever, string> = {
  model: "Each workload moves to the best-value model that meets its quality bar for its task.",
  routing: `The easy ${percent(ROUTING_EASY_SHARE)} of requests go to a cheaper model from the same provider.`,
  caching: "The repeated start of each prompt is billed at the cache price.",
  wait: "Requests that can wait use the batch API or off-peak hours.",
};

/** Why an option is in the comparison, shown under its name. */
export const OPTION_ROLE_LABELS: Record<OptionRole, string> = {
  "best-value": "Best value",
  "highest-rated": "Highest rated",
  "same-provider": "Keeps your provider",
  "lowest-cost": "Lowest cost",
  "also-qualifies": "Also meets your bar",
  today: "Your model today",
  "near-miss": "Just below your bar",
};
