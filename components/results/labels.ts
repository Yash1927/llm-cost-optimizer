// Plain-English names for the engine's levers, shared by the chart and the line breakdown.

import { ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import type { Lever } from "@/lib/engine/types";
import { percent } from "@/lib/format";

export const LEVER_LABELS: Record<Lever, string> = {
  model: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  wait: "Batch / off-peak",
};

export const LEVER_NOTES: Record<Lever, string> = {
  model: "Each workload moves to the cheapest model rated good enough for its task.",
  routing: `The easy ${percent(ROUTING_EASY_SHARE)} of requests go to a small model.`,
  caching: "The repeated start of each prompt is billed at the cache price.",
  wait: "Requests that can wait use the batch API or off-peak hours.",
};
