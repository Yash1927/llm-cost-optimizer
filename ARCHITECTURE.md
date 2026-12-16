# Architecture

Working name: **TokenTrim** ("See what your LLM bill should be"). The repo is called `llm-cost-optimizer` so the name can change without touching code.

TokenTrim is a free web app for engineers and founders who pay for LLM APIs. You describe your workload in plain English or fill a short form, and in a few seconds you see what you spend today, which cheaper models would do the same job, which pricing features you are not using, and how much you would save per month and per year. You can save the report with your email and share it with a public link.

This file explains how it works and why it is built this way. Every big decision has a "why" next to it.

---

## 1. Three rules the whole design follows

1. **AI only where a human would struggle.** Turning "we run a support bot, about 40k chats a month, long system prompt" into token counts is hard for people and easy for an LLM. Doing arithmetic on prices is easy for code and risky for an LLM. So the LLM fills the form and nothing else. Every number on the results page comes from plain, tested TypeScript.
2. **Never show a number we can't back up.** Every price traces to an official pricing page with the date we checked it (`PRICING_SOURCES.md`). Every "this model is good enough" traces to a public benchmark or provider doc (`MODEL_TIERS.md`). If savings are small, we say so.
3. **The tool works with the AI switched off.** If the LLM is down, slow, over budget or returns junk, the user lands on the manual form with a clear message. Nothing else breaks.

---

## 2. Who uses it and what they do

The user is someone who just saw an LLM bill that surprised them, usually a founding engineer or engineering lead at a seed to Series B startup. They arrive cold from a tweet, a newsletter or Hacker News, with no account and little patience.

```
Land on page ──► Describe workload ──► Review the lines ──► See results ──► Save by email / Share link
 (5 seconds to     (plain English or     (inferred values       (big numbers       (only after they
  understand it)    manual form)          marked, editable)      first)             have seen value)
```

Design decisions that come from this person:

| What they feel | What we do |
|---|---|
| "I don't know my token counts" | Plain-English box is the first thing they see. The manual form is one click away, never hidden. |
| "Don't make me sign up" | No login. Email is asked only on the results page, after they have seen their savings. |
| "Is this number real?" | Every recommendation has a one-sentence reason and a source link. Assumptions are shown, not buried. |
| "My team won't switch providers" | Each line has a "keep my current provider" switch, and the top-3 comparison shows the trade-off. |
| "I'll show this to my boss" | The results page is designed to be screenshotted, and the share link has a preview image with the savings figure. |

---

## 3. System diagram

```mermaid
flowchart LR
  subgraph Browser
    L[Landing + plain-English box]
    F[Workload form<br/>saved to localStorage]
    R[Results view]
  end

  subgraph "Next.js on Vercel (server)"
    I[/POST /api/intake/]
    G[Guards:<br/>IP rate limit, max length,<br/>daily LLM spend cap]
    V[Zod schema validation]
    E[Cost engine<br/>pure TypeScript]
    S[/POST /api/reports/]
    P[/r/:id public report page/]
    O[/r/:id/opengraph-image/]
    LD[/POST /api/leads/]
  end

  LLM[(LLM API<br/>OpenAI-compatible)]
  DB[(Neon Postgres)]
  M[(Resend email)]
  C[[Pricing catalog + model tiers<br/>typed data with source URLs]]

  L -- description --> I --> G --> LLM
  LLM -- JSON --> V -- valid lines --> F
  V -- invalid / timeout / cap hit --> F
  F -- lines --> S --> E
  C --> E
  E -- result snapshot --> DB
  S -- report id --> R
  R --> P
  P --> O
  R -- email, company, role, spend band --> LD --> DB
  LD --> M
  G <-- counters --> DB
```

The cost engine is a pure function: same inputs, same output, no network calls. The browser can also run it, which is how results show instantly while the report is being saved.

---

## 4. Data flow: from plain English to the final report

1. The user types a description (max 2,000 characters, counter shown).
2. `POST /api/intake` checks, in this order: input length, the per-IP rate limit, and today's LLM spend. If any fails, it returns a typed reason and the UI opens the manual form with a short message such as "The AI helper is resting for today. Fill the form below, it takes about a minute."
3. The server calls the LLM with a fixed system prompt (`PROMPTS.md`), a JSON schema for the output, a hard `max_tokens` and an 8 second timeout.
4. The reply is parsed and validated with Zod. Values are clamped to sane ranges, unknown model names are matched to the catalog or flagged. Anything that fails validation is treated exactly like a timeout: fall back to the manual form.
5. Valid lines appear in the form. Every field the model guessed (instead of reading it from the text) is marked "estimated" so the user knows what to check.
6. The user edits if needed and presses "Show my savings". The form state lives in `localStorage`, so a reload never loses work.
7. The browser runs the cost engine for an instant result and, at the same time, `POST /api/reports` re-runs the engine on the server (so nobody can post fake numbers), stores the inputs plus a result snapshot with the catalog version and date, and returns a short random id.
8. The URL changes to `/r/:id`. That page is public and server-rendered, with Open Graph and X card tags and a generated preview image showing the savings.
9. On the results page the user can save the report: email, plus optional company, role and monthly spend band. The lead goes to a separate table. Resend emails them the report link. High-savings reports get a "talk to Meterline" call to action.

---

## 5. Feature by feature: what, why, and the key decision

### 5.1 Workload input
- **What:** one or more lines, each with provider and model, requests per month, average input and output tokens, task type, quality requirement, repeated-prefix share (for caching) and the share of requests that can wait 24 hours (for batch).
- **Why it helps:** real teams have more than one job ("chat on Model A plus a nightly summary on Model B"). Savings differ a lot per job, so the report must too.
- **Decision:** sensible defaults per task type (for example classification: short prompts, tiny outputs) so a user can get a first result by only choosing the model and volume. Defaults are labelled.

### 5.2 Plain-English intake (the only AI feature)
- **What:** a text box that turns a description into form lines.
- **Why it helps:** token counts are the step where people give up. This removes the hardest question.
- **Decision:** the LLM returns values and a per-field `inferred` flag. The UI never calculates anything until the user has seen and accepted the lines.

### 5.3 Cost engine
- **What:** current cost, then savings from five levers, per line and in total.
- **Why it helps:** this is the product. An engineer who manages an LLM budget should read the reasoning and agree.
- **Decision:** levers are applied in a fixed order, each on the cost left after the previous one, so nothing is counted twice. Details in section 6.

### 5.4 Results page
- **What:** three headline numbers (spend today, spend after changes, yearly savings), a per-line breakdown with a one-line reason, the top three model options per line, and a chart of how much each lever contributes.
- **Why it helps:** people decide in seconds. The big numbers answer "is this worth my time", and the breakdown answers "why should I believe it".
- **Decision:** honest outcomes. Over $1,000 a month in savings shows Meterline prominently. Under $50 a month or an already efficient setup says so plainly and offers a "tell me when prices drop for my stack" signup instead of inventing savings.

### 5.5 Lead capture, storage and abuse protection
- **What:** email form after results, stored in Neon, transactional email through Resend, rate limits and caps.
- **Why it helps:** this is how the tool pays for itself for Meterline, and it must not be easy to abuse.
- **Decision:** leads and reports are separate tables, so the public report can never leak an email.

### 5.6 Shareable report URL
- **What:** `/r/:id`, public, with a generated preview image showing the savings.
- **Why it helps:** this is the growth loop. Every shared report is an ad that shows a real number.
- **Decision:** the public page shows models, volumes and savings but never email or company. The id is random and not guessable.

---

## 6. The cost engine in detail (the hardest part)

### 6.1 Inputs per line
`model`, `requests` (per month), `inTok` and `outTok` (average per request), `task`, `quality`, `prefixShare` (0 to 1, the part of input tokens that repeats), `batchShare` (0 to 1).

### 6.2 Catalog data per model (from official pricing pages)
`input`, `output` (USD per 1M tokens), and where the provider offers them: `cacheRead`, `cacheWrite`, `cacheMinTokens`, `cacheTtlMinutes`, `batchDiscount`, and whether batch and cache discounts stack. Each entry carries `sourceUrl` and `checkedOn`. `PRICING_SOURCES.md` is generated from this file, so the doc and the code can never disagree.

### 6.3 Current cost
```
current = requests × (inTok × input + outTok × output) / 1,000,000
```

### 6.4 Lever order and why

| # | Lever | Applied to | Why this position |
|---|---|---|---|
| 1 | Model choice (downgrade) | the whole line | Biggest lever, and it sets the price that every later lever multiplies. |
| 2 | Routing | the traffic left on the chosen model | Splits that traffic between the chosen model and a small model. |
| 3 | Prompt caching | each model's own prefix tokens | Computed on the model that will actually run, so we never count caching on a model we just replaced. |
| 4 | Batch | the share of requests that can wait | Applied on prices after caching, using each provider's stacking rule. |
| 5 | Committed capacity (Meterline) | the final bill | A flat 20% off list price, as the brief allows. Shown separately because it needs Meterline. |

Each lever's saving is `cost before it − cost after it`. The sum of all lever savings therefore equals `current − final` exactly. A test checks this on many inputs, and another checks that caching is computed on the new model, not the old one.

### 6.5 The levers

- **Model choice.** `MODEL_TIERS.md` puts every model in a tier per task type: `frontier`, `strong` or `basic`, or "not suitable". The quality requirement maps to allowed tiers: "must stay frontier" allows only frontier, "good enough is fine" allows frontier or strong, "cheapest that works" allows any suitable tier. We pick the cheapest allowed model at this line's token mix (input and output prices weigh differently per line). If "keep my current provider" is on, only that provider's models count.
- **Routing.** Assumption: **30% of requests are easy** (greetings, short follow-ups, simple lookups) and go to the cheapest model that is at least `basic` for this task. The rest stay on the chosen model. Why 30%: the RouteLLM study (LMSYS, https://arxiv.org/abs/2406.18665) routed about half of queries to a weaker model while keeping about 95% of GPT-4 quality. We use 30% because a generic router is not tuned to the user's traffic, and we would rather under-promise. Routing is 0 when the chosen model is already the cheapest suitable one, and the user can turn it off per line.
- **Prompt caching.** Prefix tokens per request = `prefixShare × inTok`. If that is below the provider's minimum cacheable size, the saving is 0. Otherwise we assume traffic is spread evenly over the month: one cache write per TTL window, the rest are cache reads. `writes = min(requests, minutesPerMonth / ttl)`, `reads = requests − writes`. Writes are charged at `cacheWrite` (or normal input price where writes cost nothing extra) and reads at `cacheRead`.
- **Batch.** `batchShare` of requests pay the provider's batch price. If a provider does not document that batch and cache discounts stack, batched requests get whichever single discount is larger. If a provider has no batch API, the saving is 0.
- **Committed capacity.** `final = afterBatch × 0.8`. Labelled clearly as Meterline's offer, assumed at a flat 20%.

### 6.6 What the engine refuses to do
- It never recommends a model marked "not suitable" for the task.
- It never shows a negative saving. If the user is already on the cheapest suitable model, that lever shows 0 and says why.
- It flags lines where we used defaults instead of user numbers, so the result says "estimated" where it should.

---

## 7. Plain-English intake in detail

- **Model:** a small, cheap model with structured JSON output, called through an OpenAI-compatible client. Base URL, model and key come from environment variables, so it can point at OpenAI, Groq or OpenRouter without code changes.
- **Prompt:** a fixed system prompt with the catalog's model names, the task types, the field meanings, three worked examples, and the rule "if the text does not say it, estimate it and set inferred to true". Full text and history in `PROMPTS.md`.
- **Validation:** Zod schema. Requests are integers from 1 to 10 billion, tokens from 1 to 1 million, shares from 0 to 1. Unknown models are matched to the closest catalog name or left blank and flagged for the user.
- **Failure handling:** timeout, HTTP error, invalid JSON, schema failure, rate limit or spend cap all lead to the same place: the manual form, pre-filled with whatever valid lines we have, plus a one-sentence message.

---

## 8. How LLM cost and latency stay bounded

| Guard | Value | What happens when it trips |
|---|---|---|
| Max input length | 2,000 characters (checked in the browser and on the server) | The submit button is disabled; the server rejects anything longer with 413. |
| Max output | `max_tokens` around 800 | One call has a known worst-case cost, so we can do the math below. |
| Per-IP rate limit | 5 intake calls per 10 minutes, 20 per day | 429 response; the UI opens the manual form with a short message. |
| Daily spend cap | $2 per day, tracked in Postgres from real token usage | Intake turns off for everyone until midnight UTC; the manual form keeps working. |
| Provider-side limit | Monthly budget set on the LLM key itself | A second wall in case our own counter has a bug. |
| Timeout | 8 seconds | Falls back to the manual form; the user never waits longer than that. |

Worst case: about 2,500 input and 800 output tokens per call on a small model costs a fraction of a cent, so even the full $2 cap is hundreds of calls a day. The brief's limit is $5 a day; we stop at $2 to leave room for counter error. IPs are stored only as salted hashes.

Lead form: the same per-IP limit, a honeypot field, and email format checks, so it cannot be used to send spam through Resend.

---

## 9. Data model (Neon Postgres)

```
reports        id (random, short), created_at, inputs jsonb, result jsonb,
               catalog_version, total_current, total_final, savings_monthly
leads          id, report_id → reports.id, email, company?, role?, spend_band?,
               created_at, wants_price_alerts boolean
usage_counters key (for example "ip:<hash>:2026-12-18" or "spend:2026-12-18"),
               value numeric, expires_at
```

The public page reads only `reports`. Emails and companies live only in `leads`.

---

## 10. UI and UX

The goal is a page that feels calm and fast, and a result that feels like good news.

- **One question per screen.** Landing asks one thing: describe your workload. Review asks one thing: are these numbers right. Results answer one thing: how much you would save.
- **Big numbers first.** The three headline numbers are the largest text on the page. They count up when the page opens (respecting "reduce motion"), because watching a number grow is satisfying and makes people stay for the breakdown.
- **Show the reasoning without making people read it.** One sentence per line by default, details behind a "why" toggle.
- **No decorative icons.** Clean typography, generous spacing, one accent colour for savings. A small hand-made SVG logo and charts drawn as plain SVG. No icon packs, no emoji, no stock illustrations.
- **Familiar patterns.** Form fields look like form fields, primary buttons look like buttons, and the manual form is always reachable. People should never wonder what to click.
- **Gentle motion only where it means something:** numbers counting up, bars growing in the lever chart, a short fade between steps. Nothing moves just to move.
- **Accessibility:** real labels, visible focus rings, colour contrast above WCAG AA, everything keyboard-reachable, and the chart has a text table version for screen readers.
- **Performance budget:** server-rendered pages, little client JavaScript, no chart library, one font through `next/font`. Target Lighthouse mobile at 90 or above, with the brief's floor at 85, 90 and 90.

---

## 11. Why this stack

| Choice | Why |
|---|---|
| **Next.js (App Router) + TypeScript** | One codebase for the UI, the API routes (so the LLM key stays on the server) and server-rendered share pages with Open Graph tags. TypeScript keeps the engine's money math honest. |
| **Tailwind CSS** | Fast to build a clean custom design without a template, and tiny CSS in production. |
| **Zod** | One schema gives runtime validation of LLM output and TypeScript types for free. |
| **Neon Postgres** | Real Postgres, generous free tier, serverless driver that works on Vercel. Also stores rate-limit and spend counters, so we need only one backend service. |
| **Resend** | Simple API and free tier for the report email. |
| **`next/og`** | Generates the share preview image on the server, so every report gets its own preview. |
| **Vitest** | Fast unit tests for the engine and the validators. |
| **Vercel** | Zero-config deploys for Next.js, preview URLs for every push. |
| **Plain SVG charts** | The chart is five bars. A chart library would cost more in page weight than it gives. |

---

## 12. Folder structure

```
app/
  page.tsx                    landing + plain-English box
  review/page.tsx             editable workload lines
  r/[id]/page.tsx             public report
  r/[id]/opengraph-image.tsx  preview image with the savings figure
  api/intake/route.ts         LLM intake
  api/reports/route.ts        save report (re-runs the engine)
  api/leads/route.ts          email capture + Resend
lib/
  catalog/models.ts           prices + sources (single source of truth)
  catalog/tiers.ts            quality tiers per task type + sources
  engine/                     pure cost engine, one file per lever
  intake/                     prompt, Zod schema, LLM client, fallbacks
  guards/                     rate limit, spend cap, input limits
  db/                         Neon client + SQL
components/                   form, results, chart, headline numbers
tests/                        engine and validation tests
scripts/gen-pricing-doc.ts    writes PRICING_SOURCES.md from the catalog
```

---

## 13. Testing and CI

- At least 5 engine tests: current cost, downgrade picks the cheapest allowed model, caching respects the minimum prefix size, batch, routing, the committed 20%, and the key one: **lever savings add up to the total and caching is computed on the new model**.
- At least 2 validation tests: valid LLM JSON passes, invalid or out-of-range JSON is rejected and triggers the fallback.
- GitHub Actions on every push to `main`: lint, type-check, tests. Listed in `TESTS.md`.

---

## 14. The hardest chunk, and the main risks

**Hardest:** making the savings defensible. Prices change often, caching rules differ per provider (minimum sizes, write costs, TTLs, whether batch stacks), and "which model is good enough" is a judgement. We handle it with one typed catalog that carries its sources, tiers backed by public benchmarks with the judgement calls written down, and tests that pin the lever math.

**Risks and what we do about them:**
- *Prices change during the week.* The catalog has a version and a checked date, and every saved report stores which version it used.
- *The LLM returns plausible but wrong numbers.* Inferred fields are marked, and the user confirms before anything is calculated.
- *Tier placement disagreements.* Each placement links its source, and `MODEL_TIERS.md` says where we used judgement.

---

## 15. Handling 10,000 reports a day

10,000 reports a day is about 7 per minute, so the app itself is fine. What changes:

- **Rate limits and counters move to Redis** (for example Upstash) instead of Postgres rows, so checks stay fast under bursts.
- **Preview images are cached** at the CDN by report id; they never change after creation.
- **The engine stays in the browser and on the edge**; it is pure math, so it scales with no extra cost.
- **LLM intake gets a cache** keyed by a hash of the description, because many people paste similar text, and the daily cap is raised with an alert instead of a hard wall.
- **Prices update on a schedule** with a review step, and saved reports are re-run when a price changes (this is also the "price-change alerts" bonus).
- **Leads go to Meterline's CRM** through a queue instead of only a table.
