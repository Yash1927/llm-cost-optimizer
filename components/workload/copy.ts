// Plain-English wording for the form. Values stay the engine's own; only the words people read live here.

import type { QualityRequirement, TaskType } from "@/lib/catalog/tasks";

export const TASK_CHOICES: readonly { value: TaskType; label: string; description: string }[] = [
  { value: "chat", label: "Chat", description: "Assistants and support bots" },
  { value: "classification", label: "Tagging & extraction", description: "Sorting, labelling, pulling fields" },
  { value: "summarisation", label: "Summaries", description: "Shortening documents or calls" },
  { value: "code", label: "Code", description: "Writing or reviewing code" },
  { value: "rag", label: "Q&A over documents", description: "Answers from your own data" },
  { value: "agentic", label: "Agents", description: "Multi-step work with tools" },
];

export const QUALITY_CHOICES: readonly { value: QualityRequirement; label: string; description: string }[] = [
  { value: "frontier", label: "Must stay frontier", description: "Only models scored near the best for this task. Quality comes first." },
  { value: "good-enough", label: "Good enough is fine", description: "Close to your current model on this task's tests and user votes. Most teams pick this." },
  { value: "cheapest", label: "Cheapest that works", description: "Any model rated for the task, even basic ones." },
];

export const REQUEST_PRESETS = [
  { value: 10_000, label: "10K" },
  { value: 100_000, label: "100K" },
  { value: 1_000_000, label: "1M" },
  { value: 10_000_000, label: "10M" },
] as const;
