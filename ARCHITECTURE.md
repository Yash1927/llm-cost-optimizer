# Architecture

**TokenTrim** tells a team what their LLM bill should be. You describe how you use LLMs, and you see what you pay today, what you could pay, and exactly which changes get you there, with every price linked to its source.

---

## The big idea

```
  You describe your workload      AI turns it into cards       You check the cards      Plain code does the maths
  "40k support chats a month"  →  model, requests, tokens   →  fix anything wrong    →  savings, with sources
                                   (the only AI step)                                    (no AI here)
```

Three rules:

1. **AI only fills the form.** Guessing token counts from a sentence is hard for people and easy for an LLM. Arithmetic is easy for code and risky for an LLM. So every number in a report comes from tested code in `lib/engine`.
2. **Every number has a source.** Prices link to official pricing pages (`PRICING_SOURCES.md`). "This model is good enough" links to a public benchmark (`MODEL_TIERS.md`). Both files are generated from the code, and a test fails if they drift.
3. **It still works when the AI doesn't.** If the AI is off, slow, wrong or over budget, you see a short message and fill in the cards by hand. Nothing else breaks.

---

## The system in one picture

```mermaid
flowchart LR
  subgraph Browser
    F[Form cards<br/>saved in localStorage] --> E1[Cost engine<br/>loaded on demand]
    E1 --> UI[Savings plan]
  end
  F -- "description" --> I["/api/intake"]
  I -- "length, rate limit, daily budget" --> L[(LLM, any OpenAI-compatible API)]
  L -- "JSON" --> V{"Zod schema"}
  V -- "valid: cards marked AI estimate" --> F
  V -- "invalid / timeout / over budget: message" --> F
  UI -- "workload" --> R["/api/reports"]
  R --> E2[Same engine<br/>on the server] --> D[(Neon Postgres)]
  UI -- "email" --> M["/api/leads"] --> D
  M --> X[Resend email<br/>with report link]
  D --> S["/r/[id] public page<br/>+ preview image"]
  P[Price list + tiers<br/>with sources] --> E1 & E2
```

---

## From a sentence to a shareable report

1. You type a description (10 to 2,000 characters), or fill in the cards yourself.
2. Before calling the AI, the server checks the length, this IP's rate limit (5 per 10 minutes, 20 a day) and today's budget. If any check fails, you get a one-line message and the cards still work.
3. The AI gets a fixed prompt (`PROMPTS.md`) and must answer with JSON in a fixed shape, within 8 seconds.
4. The answer must pass a Zod schema: only model ids we price, only known task types, numbers within limits. Anything the AI left blank is filled with a default. Every guess is marked **AI estimate** on the card.
5. You check the cards and press **Show my savings**. Nothing is calculated before that.
6. The engine runs in your browser, so results are instant and update as you edit.
7. **Share** saves the workload. The server runs the engine again itself (it never trusts totals from the browser) and stores the price date, so the report always shows the same numbers. You get a link like `/r/k3Hp9xQ2mT`: random, 10 characters, not guessable.
8. **Email me this report** stores your email in a separate table and sends the link. The public page never shows an email or company name.

---

## How the savings are calculated

Four moves you can make, applied one after another, then Meterline's discount on what is left. Each move works on the bill the move before it left, so nothing is counted twice. A test checks that the moves add up exactly to the total saving.

```
  Today's bill                                       $12,400
    − 1. A cheaper model that is good enough           −6,350   ← changes every token's price, so it goes first
    − 2. Send the easy 30% to a cheaper model            −840   ← only on the traffic that is left
    − 3. Cache the repeated start of each prompt       −1,163   ← on the model you will actually use
    − 4. Batch or off-peak for requests that can wait    −225   ← on what is left after caching
    = Your new bill                                     $3,822
    − Meterline's committed discount (flat 20%)          −764   ← shown on its own: a deal you sign, not a change you make
```
*(The worked example on the home page, at prices checked 16 Dec 2026 and quality scores checked 19 Dec 2026.)*

- **Cheaper model.** Every model has a 0-100 score per task type, built from task-specific tests and blind user votes (`MODEL_TIERS.md` lists every value, weight and source). "Must stay frontier" accepts models within 5 points of the best for the task; "good enough" accepts models at most 10 points below the one you use today and never below the Strong band; "cheapest that works" accepts anything in the Basic band. Among those that cost less than today, we take the lowest final cost after routing, caching and batch, counting an extra 10% of today's bill for a model from another provider (new contract, new evals). Unless you asked for the cheapest, we then take the highest-scoring model within 15% of that price. No pick ever costs more than keeping today's model with the cheaper settings: if today's model is below your bar and everything that meets it costs more, we keep it and say so. The top 3, listed cheapest first, are real alternatives: the pick, the highest-rated cheaper option, the best option that keeps your provider (or the cheapest), and a model just under your bar, marked as such, when fewer qualify.
- **Routing.** We assume 30% of requests are easy and can go to a cheaper model from the same provider, at most one quality step down: a "must stay frontier" line routes only to models that would pass "good enough", other lines to models rated at least Basic. The RouteLLM study (https://arxiv.org/abs/2406.18665) routed about half of queries to a weaker model and kept about 95% of GPT-4 quality; we use 30% to stay on the safe side. It is a switch per card.
- **Caching.** Only the repeated prefix is cached, only if it is longer than the provider's minimum, and only if it is cheaper than not caching. A write is counted only when a request finds the cache cold: with requests arriving at random, that happens with probability e^(−rate × cache lifetime). Teams that already cache say so with a switch, and their bill today then includes the cache discount, so no caching saving is counted twice. Both came from testing the tool on TalkMate's real usage: the first version priced its voice coach at 4× the real bill; now it is within about 50%, the rest being a reseller's prices versus the provider's official ones.
- **Batch / off-peak.** Requests that can wait get the batch price. DeepSeek has no batch API but is half price off-peak, so there "can wait" means "run it off-peak". Where a provider does not say batch and cache discounts stack, we give only the bigger one.
- **Prices that change on a known date** (Gemini 3.8 Flash doubles on 1 January 2027) are in the catalog with their date, and the engine prices everything for the day you ask.

The engine never recommends a model below your quality bar, never shows a negative saving, and says so plainly when your setup is already lean.

---

## Keeping the AI cheap, fast and safe

| Guard | Limit | What happens when it trips |
|---|---|---|
| Input | 10 to 2,000 characters | Can't submit; counter shows the length |
| Rate limit per hashed IP | 5 calls per 10 minutes, 20 per day | "Try again later, or fill in the cards" |
| Daily spend cap | `LLM_DAILY_CAP_USD`, default $2, never above $5 in code | AI helper off until tomorrow; everything else works |
| Output size | 900 tokens | Keeps every call's worst-case cost known |
| Timeout | 8 s on the server, 15 s in the browser | Message, cards unchanged |
| Provider-side limit | A credit limit on the API key itself | A second wall if our counter ever failed |

**How the cap works.** Before each call, the worst-case cost (the 3,412-character system prompt plus 2,000 characters of input, counted at 3 characters per token, plus 900 output tokens) is reserved against today's total in Postgres. After the call, the reservation is swapped for the real cost from the API's usage numbers. So even 100 requests arriving at once cannot pass the cap. On Groq's `gpt-oss-20b` ($0.17 / $0.36 per 1M tokens) one call costs at most $0.00063, so $2 covers about 3,170 descriptions a day.

**Latency.** One LLM call per description, `temperature: 0`, JSON mode, no retries. Everything after that (the engine, the results, the charts) is local and instant.

IPs are stored only as salted hashes. The lead form has the same rate limit plus a hidden honeypot field: bots that fill it get a success reply and nothing is stored.

---

## What we store

```
 reports   →  workload lines, price date, totals, verdict        (public through /r/<id>)
 leads     →  email, optional company / role / spend band,
              intent, wants a call, hashed IP, report id         (private, never rendered)
 counters  →  rate-limit windows and today's AI spend            (internal, expiring)
```

Schema: `db/schema.sql`. Public pages read only `reports`, so personal data cannot leak into a shared link.

---

## Code map

| Folder | What lives there |
|---|---|
| `lib/catalog` | Prices, cache and batch rules per model, benchmark scores, tiers. Every number carries its source URL and check date. |
| `lib/engine` | The cost engine: one file per lever, `analyze.ts` applies them in order. Pure functions, no I/O. |
| `lib/intake` | The LLM prompt, the client, the Zod schema for its answer and the intake flow with its guards. |
| `lib/guards` | Rate limits and the spend cap over a small counter interface (memory in tests, Postgres in production). |
| `lib/reports`, `lib/leads`, `lib/email`, `lib/db` | Saving reports, capturing leads, sending the email, the database client. |
| `components` | The site: `site` (hero, steps, FAQ), `workload` (the form), `intake` (the AI box), `results` (statement, chart, comparison, sharing). |
| `scripts/render-docs.ts` | Generates `PRICING_SOURCES.md`, `MODEL_TIERS.md` and `PROMPTS.md` from the code. |
| `tests` | Engine, intake, guards, leads, form helpers and doc drift tests (see `TESTS.md`). |

---

## Why this stack

| Tool | Why |
|---|---|
| Next.js 16 + TypeScript | One project for the page, the API routes (so the AI key stays on the server) and the share pages with preview images. Cache Components lets the home page ship as static HTML and share pages stream the report into a prerendered shell. |
| Tailwind CSS 4 | A custom design without a template. |
| Zod | Checks the AI's answer, stored reports and every API body at runtime, and gives TypeScript types from the same schema. |
| Neon Postgres (HTTP driver) | Real Postgres with a free tier; no connection pool to manage in serverless functions. It also holds the rate-limit and spend counters, so there is one backend. |
| Resend | One REST call for the "here is your report" email, no SDK. |
| `next/og` | A preview image with the savings number for every shared link. |
| Vitest | Fast tests; file snapshots keep the generated docs honest. |
| Vercel | Push to deploy, environment variables per environment. |

No chart library: the waterfall and bars are plain HTML, which keeps the JavaScript small. The engine and results are loaded only when someone asks for results. Mobile Lighthouse on the production build: Performance 91, Accessibility 100, Best Practices 100, SEO 100.

---

## The hardest part

Making the recommendation trustworthy, not just cheap. The first version rated any model scoring 35+ on the Intelligence Index as "Strong" for everyday tasks, so Claude Haiku 5.5 (37, about half the top score, and a fortieth of the price) won almost every "good enough" workload. Raising the bar to 45 fixed that case but not the cause: one overall index decided the tier and price decided everything inside it, so every coding line on "good enough" got GPT-6.1 Terra and every "must stay frontier" line got GPT-6.2 Sol, whatever the team started from. The fix was to score each task on its own evidence (coding tests and coding votes for code, long-document tests and long-prompt votes for RAG), compare candidates with the team's current model instead of a fixed cut-off, count the real cost of switching provider, and keep routing inside the quality bar. Checked across 8 starting models, 6 task types and 3 quality bars: six different flagship and mid models used to get one identical pick in all 18 task-and-bar combinations; now that happens in 1 (chat on "good enough", where Gemini 4 Hydrogen is the best value on the evidence), and every pick can be traced to numbers in `MODEL_TIERS.md`.

---

## At 10,000 reports a day

That is about 7 a minute, well within what the app handles today. What we would change:

- **AI budget.** If 30% of visitors use the AI box, that is about 3,000 calls a day, right at the $2 cap. We would cache answers for identical descriptions, move to the cheapest model that passes our intake tests, and raise the cap knowingly.
- **Counters move to Redis** (Upstash), so hot rate-limit rows stop hitting Postgres on every request.
- **Prices update on a schedule**, saved reports are re-run when a price changes, and that powers "tell me when prices drop" emails.
- **Leads go to Meterline's CRM** through a queue, with retries for email.
- **Share pages and preview images** are already cached forever (reports never change), so they cost nothing extra at scale.
