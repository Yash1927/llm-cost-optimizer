// The task types and quality choices a user picks for each workload line.

export const TASK_TYPES = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

/** How good a model is at one task type. Higher in this list means better. */
export const QUALITY_TIERS = ["frontier", "strong", "basic"] as const;
export type QualityTier = (typeof QUALITY_TIERS)[number];

export const TIER_LABELS: Record<QualityTier, string> = {
  frontier: "Frontier",
  strong: "Strong",
  basic: "Basic",
};

/** What the user is willing to accept for a line. */
export const QUALITY_REQUIREMENTS = ["frontier", "good-enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** Which tiers each requirement allows. */
export const ALLOWED_TIERS: Record<QualityRequirement, readonly QualityTier[]> = {
  frontier: ["frontier"],
  "good-enough": ["frontier", "strong"],
  cheapest: ["frontier", "strong", "basic"],
};
