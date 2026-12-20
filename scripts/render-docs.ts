// Builds PRICING_SOURCES.md and MODEL_TIERS.md from the catalog, so the docs can never disagree
// with the numbers the engine uses. Run `npm run gen:docs` after changing the catalog;
// tests/docs/docs.test.ts fails if a doc is out of date. PROMPTS.md is generated the same way.

import { INTAKE_LIMITS } from "../lib/guards/limits";
import { MAX_DESCRIPTION_CHARS, MIN_DESCRIPTION_CHARS } from "../lib/intake/constants";
import { HARD_DAILY_CAP_USD, LLM_MAX_OUTPUT_TOKENS, LLM_TIMEOUT_MS } from "../lib/intake/llm";
import { PROMPT_VERSION, SYSTEM_PROMPT, userPrompt } from "../lib/intake/prompt";
import { INTAKE_MESSAGES } from "../lib/intake/service";
import { BENCHMARKS_CHECKED_ON, EVIDENCE, SOURCES, type SourceId } from "../lib/catalog/benchmarks";
import { MODELS, PROVIDER_NAMES } from "../lib/catalog/models";
import {
  REQUIREMENT_LABELS,
  TASK_LABELS,
  TASK_TYPES,
  TIER_LABELS,
  type TaskType,
} from "../lib/catalog/tasks";
import { MIN_COVERAGE, TASK_WEIGHTS, TIER_GAPS, bestScore, taskScore, tierOf } from "../lib/catalog/tiers";
import { GOOD_ENOUGH_MAX_DROP, NEAR_MISS_POINTS, QUALITY_STEP_UP_SHARE, SWITCH_COST_SHARE } from "../lib/engine/constants";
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

const fmt1 = (n: number) => n.toFixed(1);

function scoreCell(modelId: string, task: TaskType): string {
  const scored = taskScore(modelId, task);
  if (!scored) return "–";
  const tier = tierOf(modelId, task);
  const partial = scored.coverage < 1 ? "\\*" : "";
  return `${fmt1(scored.score)}${partial} ${tier ? TIER_LABELS[tier] : "(below Basic)"}`;
}

function weightRows(): string[] {
  return TASK_TYPES.map((task) => {
    const parts = Object.entries(TASK_WEIGHTS[task]).map(([source, weight]) => `${SOURCES[source as SourceId].name} ${Math.round(weight * 100)}%`);
    return `| ${TASK_LABELS[task]} | ${parts.join(", ")} |`;
  });
}

function rawValue(modelId: string, source: SourceId): string {
  const value = EVIDENCE[modelId]?.values[source];
  if (value === undefined) return "–";
  return SOURCES[source].scale === "elo" ? String(Math.round(value)) : `${value}%`;
}

function evidenceLine(model: ModelEntry): string {
  const evidence = EVIDENCE[model.id];
  const tests = evidence?.aa ? `tests: [${evidence.aa.variant}](${evidence.aa.url})` : "tests: none found";
  const votes = evidence?.arena ? `votes: LMArena row "${evidence.arena.variant}"` : "votes: not on the LMArena boards we use";
  const missing = (Object.keys(SOURCES) as SourceId[]).filter((s) => evidence?.values[s] === undefined).map((s) => SOURCES[s].name);
  const gaps = missing.length > 0 ? `; no result on ${missing.join(", ")}` : "";
  return `- ${model.name}: ${tests}; ${votes}${gaps}.`;
}

export function renderModelTiers(): string {
  const sourceIds = Object.keys(SOURCES) as SourceId[];
  const out: string[] = [
    "# Model tiers",
    "",
    "How good each model is at each kind of work, and how the engine uses that to pick a model. Every score comes from public, task-specific tests and blind votes by real users, never from price and never from one overall index.",
    "",
    "This file is generated from `lib/catalog/benchmarks.ts`, `lib/catalog/tiers.ts` and `lib/engine/constants.ts` by `npm run gen:docs`.",
    "",
    "## How a score is worked out",
    "",
    "1. **Evidence per task.** Each kind of work uses the sources that test it, plus human votes where they exist:",
    "",
    "| Task | Sources and weights |",
    "| --- | --- |",
    ...weightRows(),
    "",
    "2. **One scale.** Each result becomes 0-100 against the best model in this list: a pass rate is shown as a share of the best pass rate, and an Elo rating as twice the chance of beating the best model in a head-to-head (the best scores 100, a model 190 Elo points behind scores 50).",
    `3. **Enough evidence.** A model is rated for a task only when sources carrying at least ${Math.round(MIN_COVERAGE * 100)}% of the weight have a result for it. The score is then the weighted average of the results it has. Scores built on part of the weight are marked \\*.`,
    `4. **Tiers** are bands below the best score for the task: Frontier within ${TIER_GAPS.frontier} points, Strong within ${TIER_GAPS.strong}, Basic within ${TIER_GAPS.basic}. Further below, or without enough evidence, a model is not rated (–) and never suggested.`,
    "",
    "## How the engine picks a model",
    "",
    "| Quality requirement | A model qualifies when its score for the task is at least |",
    "| --- | --- |",
    `| ${REQUIREMENT_LABELS.frontier} | the best score minus ${TIER_GAPS.frontier} (Frontier band) |`,
    `| ${REQUIREMENT_LABELS["good-enough"]} | your current model's score minus ${GOOD_ENOUGH_MAX_DROP}, and never below the Strong band |`,
    `| ${REQUIREMENT_LABELS.cheapest} | the best score minus ${TIER_GAPS.basic} (Basic band) |`,
    "",
    "Among the models that qualify and cost less than today's:",
    "",
    `- **Switching provider has a cost.** A model from another provider is treated as costing ${Math.round(SWITCH_COST_SHARE * 100)}% of today's bill more, so it has to save clearly more than staying. The cost we show is never changed by this.`,
    `- **Best value, not just cheapest.** Unless you chose "${REQUIREMENT_LABELS.cheapest}", we take the highest-scoring model that costs at most ${Math.round(QUALITY_STEP_UP_SHARE * 100)}% more than the cheapest one.`,
    "- **Never dearer than staying.** No pick costs more than keeping your current model with the cheaper settings. If your model is below your bar and every model that meets it costs more than that, we keep yours, say so, and show the dearer option that meets the bar.",
    `- **Routing respects the bar.** Easy requests go one step down at most, to a model from the same provider: "${REQUIREMENT_LABELS.frontier}" routes only to models that would pass "${REQUIREMENT_LABELS["good-enough"]}", and other lines only to models rated at least Basic.`,
    `- **The top 3 are real alternatives:** the pick, the highest-rated option that still costs less than today, the best option that keeps your provider (or the cheapest option), then other models that meet the bar, then your current model. When fewer qualify, a cheaper model within ${NEAR_MISS_POINTS} points of the bar is shown and marked as below it. The table lists them cheapest first.`,
    "",
    "## Scores by model",
    "",
    `| Model | Provider | ${TASK_TYPES.map((t) => TASK_LABELS[t]).join(" | ")} |`,
    `| --- | --- | ${TASK_TYPES.map(() => "---").join(" | ")} |`,
    ...MODELS.map((m) => `| ${m.name} | ${PROVIDER_NAMES[m.provider]} | ${TASK_TYPES.map((t) => scoreCell(m.id, t)).join(" | ")} |`),
    `| *Best in list* | | ${TASK_TYPES.map((t) => fmt1(bestScore(t))).join(" | ")} |`,
    "",
    "## The evidence",
    "",
    `Every value below was copied from its source on ${BENCHMARKS_CHECKED_ON}. A dash means the source had no result for that model; we never fill one in by hand.`,
    "",
    ...sourceIds.map((id) => {
      const s = SOURCES[id];
      return `- **${s.name}** (${s.publisher}, ${s.kind === "votes" ? "blind user votes" : "test"}, ${s.scale === "elo" ? "Elo" : "pass rate"}): ${s.about} ${s.url}`;
    }),
    "",
    `| Model | ${sourceIds.map((id) => SOURCES[id].name).join(" | ")} |`,
    `| --- | ${sourceIds.map(() => "---").join(" | ")} |`,
    ...MODELS.map((m) => `| ${m.name} | ${sourceIds.map((id) => rawValue(m.id, id)).join(" | ")} |`),
    "",
    "Where each model's results come from:",
    "",
    ...MODELS.map(evidenceLine),
    "",
    "## What we looked at and left out",
    "",
    "- **One overall index.** The previous version tiered models on the Artificial Analysis Intelligence Index alone, then picked the cheapest in each tier, so most coding workloads got the same model whatever the team used. The index mixes science and general knowledge into a coding decision, so it is no longer used.",
    "- **Usage share** (for example OpenRouter's rankings by task). It shows what developers pay for, which mixes price with quality and leaves out most models in this list, so it would reward popularity rather than fit. It is not in the score.",
    "- **LMArena's overall board.** The category boards (Coding, Multi-Turn, Instruction Following, Longer Query) match our tasks better, so we use those.",
    "",
    "## Known limits",
    "",
    "- Test results are for each model's best reasoning setting. Those settings write more output tokens, so a cheap model can cost more than its price suggests. The engine uses the output tokens you enter.",
    "- New models have fewer human votes, so their Elo can still move by 10 to 20 points. Differences of a few points between models are within what the sources can tell apart.",
    "- Gemini models refuse to guess far more often than others on AA-Omniscience, which helps them on chat, summaries, RAG and extraction. That is a real strength for answering from documents, but it is one signal among several, so its weight is capped at 20%.",
    "- Agentic work has no vote-based board that covers these models, so its score rests on tests only.",
    "- Before switching a production workload, run your own evals on a sample of real traffic.",
  ];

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
