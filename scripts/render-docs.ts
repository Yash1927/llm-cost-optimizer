// Builds PRICING_SOURCES.md and MODEL_TIERS.md from the catalog, so the docs can never disagree
// with the numbers the engine uses. Run `npm run gen:docs` after changing the catalog;
// tests/docs/docs.test.ts fails if a doc is out of date. PROMPTS.md is generated the same way.

import { INTAKE_LIMITS } from "../lib/guards/limits";
import { MAX_DESCRIPTION_CHARS, MIN_DESCRIPTION_CHARS } from "../lib/intake/constants";
import { HARD_DAILY_CAP_USD, LLM_MAX_OUTPUT_TOKENS, LLM_TIMEOUT_MS } from "../lib/intake/llm";
import { PROMPT_VERSION, SYSTEM_PROMPT, userPrompt } from "../lib/intake/prompt";
import { INTAKE_MESSAGES } from "../lib/intake/service";
import { AA_INDEX, AA_SCORES, ARENA_SCORES, BENCHMARKS_CHECKED_ON, LMARENA } from "../lib/catalog/benchmarks";
import { MODELS, PROVIDER_NAMES } from "../lib/catalog/models";
import {
  ALLOWED_TIERS,
  QUALITY_REQUIREMENTS,
  REQUIREMENT_LABELS,
  TASK_LABELS,
  TASK_TYPES,
  TIER_LABELS,
  type TaskType,
} from "../lib/catalog/tasks";
import { CUTOFFS, JUDGEMENTS, tierOf } from "../lib/catalog/tiers";
import type { ModelEntry, ProviderId, Source } from "../lib/catalog/types";

/** $8, $0.40, $0.125: money with at least two decimals once there is a fraction. */
function usd(amount: number): string {
  const decimals = String(amount).split(".")[1]?.length ?? 0;
  return `$${decimals === 1 ? amount.toFixed(2) : String(amount)}`;
}

const cite = (source: Source) => `${source.url} — checked ${source.checkedOn}`;
const percentOff = (discount: number) => `${Math.round(discount * 100)}% off`;
const unique = <T>(items: T[]) => [...new Set(items)];

function byProvider(): [ProviderId, ModelEntry[]][] {
  const providers = unique(MODELS.map((m) => m.provider));
  return providers.map((p) => [p, MODELS.filter((m) => m.provider === p)]);
}

function waitLine(model: ModelEntry): string | null {
  const wait = model.wait;
  if (!wait || !model.sources.wait) return null;
  const stacking = wait.stacksWithCache
    ? "cache discounts also apply"
    : "we apply only the larger of the batch and cache discounts";
  if (wait.kind === "off-peak") {
    const peakHours = Math.round((model.peak?.peakShareOfWeek ?? 0) * 168);
    return `- Off-peak hours: ${percentOff(wait.discount)} input and output outside the ${peakHours} peak hours a week; ${stacking} — ${cite(model.sources.wait)}`;
  }
  return `- Batch API: ${percentOff(wait.discount)} input and output for requests that can wait up to 24 hours; ${stacking} — ${cite(model.sources.wait)}`;
}

function scheduleLines(model: ModelEntry): string[] {
  return (model.schedule ?? []).map((change) => {
    const parts: string[] = [];
    if (change.prices?.input !== undefined && change.prices.output !== undefined) {
      parts.push(`input ${usd(change.prices.input)} / output ${usd(change.prices.output)}`);
    }
    if (change.cache?.write !== undefined) {
      const read = change.cache.read !== undefined ? ` / read ${usd(change.cache.read)}` : "";
      parts.push(`cache write ${usd(change.cache.write)}${read}`);
    }
    return `- Announced change, ${model.name} from ${change.effectiveFrom}: ${parts.join("; ")} per 1M tokens — ${cite(model.sources.prices)}`;
  });
}

/** Notes every model of the provider shares are listed once; the rest name the models they apply to. */
function providerNotes(models: ModelEntry[]): string[] {
  const allNotes = unique(models.flatMap((m) => [...(m.notes ?? []), ...(m.schedule ?? []).map((c) => c.note)]));
  return allNotes.map((note) => {
    const owners = models.filter((m) => m.notes?.includes(note) || m.schedule?.some((c) => c.note === note));
    return owners.length === models.length ? `- ${note}` : `- ${owners.map((m) => m.name).join(", ")}: ${note}`;
  });
}

export function renderPricingSources(): string {
  const out: string[] = [
    "# Pricing sources",
    "",
    "Every price the cost engine uses, with the official page it came from and the day it was checked.",
    "Prices are US dollars per 1 million tokens, standard tier, for prompts up to 100,000 tokens.",
    "",
    "This file is generated from `lib/catalog/models.ts` by `npm run gen:docs`. Please do not edit it by hand: a test fails when the two disagree.",
  ];

  for (const [provider, models] of byProvider()) {
    out.push("", `## ${PROVIDER_NAMES[provider]}`);
    for (const model of models) {
      out.push(`- ${model.name} (\`${model.apiModel}\`): input ${usd(model.prices.input)} / output ${usd(model.prices.output)} per 1M tokens — ${cite(model.sources.prices)}`);
      if (model.cache) {
        const source = model.sources.cache ?? model.sources.prices;
        out.push(`- Prompt caching for ${model.name}: write ${usd(model.cache.write)} / read ${usd(model.cache.read)} per 1M tokens — ${cite(source)}`);
      }
    }
    out.push(...unique(models.map(waitLine).filter((line): line is string => line !== null)));
    out.push(...models.flatMap(scheduleLines));
    out.push("", "Notes:", ...providerNotes(models));
  }

  return out.join("\n") + "\n";
}

// ── MODEL_TIERS.md ──

const tierCell = (modelId: string, task: TaskType) => {
  const tier = tierOf(modelId, task);
  return tier ? TIER_LABELS[tier] : "–";
};

function cutoffRows(): string[] {
  const groups = new Map<string, TaskType[]>();
  for (const task of TASK_TYPES) {
    const c = CUTOFFS[task];
    const key = `${c.frontier}+ | ${c.strong}+ | ${c.basic}+`;
    groups.set(key, [...(groups.get(key) ?? []), task]);
  }
  return [...groups].map(([key, tasks]) => `| ${tasks.map((t) => TASK_LABELS[t]).join(", ")} | ${key} |`);
}

function placementSource(model: ModelEntry): string {
  const judged = JUDGEMENTS[model.id];
  if (judged) return `- ${model.name}: judgement call (see above) — ${judged.sourceUrl} — checked ${BENCHMARKS_CHECKED_ON}`;
  const scored = AA_SCORES[model.id];
  if (!scored) return `- ${model.name}: no public benchmark score found, so it is not rated for any task`;
  const arena = ARENA_SCORES[model.id];
  const crossCheck = arena ? `; LMArena ${arena.score} (${arena.variant})` : "";
  return `- ${model.name}: Intelligence Index ${scored.score} (${scored.variant})${crossCheck} — ${AA_INDEX.url} — checked ${BENCHMARKS_CHECKED_ON}`;
}

export function renderModelTiers(): string {
  const out: string[] = [
    "# Model tiers",
    "",
    "Which models are good enough for which kind of work. The engine only suggests a model for a workload line when the model's tier for that task meets the line's quality requirement.",
    "",
    "| Quality requirement | Tiers it accepts |",
    "| --- | --- |",
    ...QUALITY_REQUIREMENTS.map((q) => `| ${REQUIREMENT_LABELS[q]} | ${ALLOWED_TIERS[q].map((t) => TIER_LABELS[t]).join(", ")} |`),
    "",
    "This file is generated from `lib/catalog/tiers.ts` and `lib/catalog/benchmarks.ts` by `npm run gen:docs`.",
    "",
    "## How a tier is decided",
    "",
    `The main source is the [${AA_INDEX.name}](${AA_INDEX.url}) ([method](${AA_INDEX.method})), checked ${BENCHMARKS_CHECKED_ON}. ${AA_INDEX.about}`,
    "",
    "A model's score maps to a tier with fixed cut-offs. Coding and agentic work break first on weaker models, so they need higher scores:",
    "",
    "| Task types | Frontier | Strong | Basic |",
    "| --- | --- | --- | --- |",
    ...cutoffRows(),
    "",
    "A score below Basic, or no score at all, means \"not rated\" (shown as –). The engine never suggests a model for a task it is not rated for. People can still pick it as the model they use today.",
    "",
    "## Tiers by model",
    "",
    `| Model | Provider | Index score | ${TASK_TYPES.map((t) => TASK_LABELS[t]).join(" | ")} |`,
    `| --- | --- | --- | ${TASK_TYPES.map(() => "---").join(" | ")} |`,
    ...MODELS.map((m) => {
      const score = AA_SCORES[m.id]?.score ?? (JUDGEMENTS[m.id] ? "judgement" : "not scored");
      return `| ${m.name} | ${PROVIDER_NAMES[m.provider]} | ${score} | ${TASK_TYPES.map((t) => tierCell(m.id, t)).join(" | ")} |`;
    }),
    "",
    "## Judgement calls",
    "",
    "These models have no Intelligence Index score but are too useful to leave out. Each one is placed by hand, with the reason written down.",
  ];

  for (const [modelId, judgement] of Object.entries(JUDGEMENTS)) {
    const model = MODELS.find((m) => m.id === modelId);
    out.push("", `### ${model?.name ?? modelId}`, "", judgement.reason, "", `Source: ${judgement.sourceUrl}, checked ${BENCHMARKS_CHECKED_ON}.`);
  }

  out.push(
    "",
    "## Source for every placement",
    "",
    `Cross-checks use the [${LMARENA.name}](${LMARENA.url}): ${LMARENA.about}`,
    "",
    ...MODELS.map(placementSource),
    "",
    "## Known limits",
    "",
    "- One overall score is a blunt tool. Task-specific boards (SWE-bench, BFCL, Aider) did not list these models when we checked, so the Index is the most complete public ranking we found.",
    "- Scores are for each model's best reasoning setting (Max or High). Those settings write more output tokens, so a cheap model can cost more than its price suggests. The engine uses the output tokens you enter.",
    "- Tiers are a starting point. Before switching a production workload, run your own evals on a sample of real traffic.",
  );

  return out.join("\n") + "\n";
}

// ── PROMPTS.md ──

export function renderPrompts(): string {
  const failures = Object.entries(INTAKE_MESSAGES)
    .map(([code, message]) => `| \`${code}\` | ${message} |`)
    .join("\n");
  return [
    "# Prompts",
    "",
    "The only place this product uses an LLM is the plain-English intake: turning a description such as \"a support bot on GPT-4-class models, about 40k chats a month\" into workload lines for the form. Costs, recommendations and savings are deterministic code (`lib/engine`), never the LLM.",
    "",
    "This file is generated from `lib/intake/prompt.ts` and `lib/intake/service.ts` by `npm run gen:docs`, so it always matches the prompt in production.",
    "",
    `Prompt version: **${PROMPT_VERSION}**`,
    "",
    "## How it is called",
    "",
    "- Endpoint: `POST /api/intake` (server only; the API key never reaches the browser).",
    "- Any OpenAI-compatible chat API, chosen with `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY`.",
    `- \`temperature: 0\`, \`response_format: {"type": "json_object"}\`, at most ${LLM_MAX_OUTPUT_TOKENS} output tokens, ${LLM_TIMEOUT_MS / 1000} second timeout.`,
    "",
    "## System prompt",
    "",
    "```text",
    SYSTEM_PROMPT,
    "```",
    "",
    "## User message",
    "",
    "The visitor's text, trimmed and wrapped in tags so it reads as data:",
    "",
    "```text",
    userPrompt("{description}"),
    "```",
    "",
    "## What happens to the answer",
    "",
    "1. The reply must parse as JSON, then pass the Zod schema in `lib/intake/schema.ts`: only model ids from our catalog, only known task and quality ids, counts and shares inside their limits, 1 to 10 lines.",
    "2. Anything the model left as `null` is filled with a default, and every estimated or defaulted field is marked **AI estimate** in the form.",
    "3. The browser checks the server's answer again, then fills the cards. Nothing is calculated until the visitor reviews the cards and presses Show my savings.",
    "4. If any step fails, the form stays as it was and the visitor sees one of the messages below.",
    "",
    "| Failure | What the visitor sees |",
    "| --- | --- |",
    failures,
    "",
    "## Why it is written this way",
    "",
    "- **The model list is in the prompt.** The LLM can only choose models we price, and the schema enforces the same list again. An older or unknown model maps to the same provider's model at the same level (flagship, mid, small) and is marked as estimated, so \"GPT-4-class\" still lands somewhere sensible.",
    "- **`null` instead of a guess.** When the text gives nothing to go on, the model returns `null` and our code fills a documented default. A made-up number from the model would look exactly like a real one; a default we chose is known and marked.",
    "- **The `inferred` list.** The model says which fields it estimated, so the form can mark them **AI estimate** for review, as the brief asks. Defaults we fill in are marked too.",
    "- **The conversion rules are spelled out** (per day × 30, per week × 4.3, 1 token ≈ 0.75 words, \"nightly\" means it can wait). The model does the arithmetic a person would, the same way every time.",
    "- **The description is wrapped in tags and treated as data**, with a rule to ignore instructions inside it, so a pasted prompt can't redirect the model.",
    "- **`temperature: 0` and JSON mode.** The same description gives the same cards, and a malformed answer fails fast instead of half-filling the form.",
    "",
    "## What we tried that did not work",
    "",
    "- **Intake v1 rejected one of our own examples.** Tested live with `gpt-4o-mini`, *\"Our coding agent uses Claude Fable 5.2, around 3,000 tasks a day with big prompts, and it must stay top quality\"* came back as valid, sensible JSON. But the model's `inferred` list named a field we don't track, and the schema rejected the whole answer for it, so the visitor got the fallback message. Server logs (field paths only, never the visitor's text) showed `lines.0.inferred.0: Invalid option`. Two fixes in v2: the prompt now lists the only allowed names, and the schema drops unknown names from `inferred` (it only decides which values get an \"AI estimate\" badge) while every real value is still checked strictly. The same description now fills one card correctly: Claude Fable 5.2, code, 90,000 requests a month, must stay frontier.",
    "- **Being strict everywhere is not the same as being safe.** A field that only drives a badge should not be able to sink an answer; a field that drives the maths should. The schema now reflects that split.",
    "",
    "## Guards",
    "",
    `- Input: ${MIN_DESCRIPTION_CHARS} to ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters.`,
    `- Rate limit per hashed IP: ${INTAKE_LIMITS.perTenMinutes} calls per 10 minutes and ${INTAKE_LIMITS.perDay} per day.`,
    `- Daily spend cap: \`LLM_DAILY_CAP_USD\` (default $2), never more than $${HARD_DAILY_CAP_USD} whatever the setting. Before each call the worst-case cost (prompt plus input at 3 characters per token, plus ${LLM_MAX_OUTPUT_TOKENS} output tokens) is reserved against today's total; after the call the reservation is replaced with the real cost from the API's usage numbers. When the next call could pass the cap, the endpoint answers \`cap_reached\` and the visitor fills in the cards by hand. The rest of the site keeps working.`,
    "",
  ].join("\n");
}
