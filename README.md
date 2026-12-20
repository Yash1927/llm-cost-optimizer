# TokenTrim

**Find the waste in your LLM bill.** TokenTrim is a free tool for founders and engineering leads who pay for LLM APIs: describe what you run, in plain English or with a short form, and see what you pay today, what you could pay, and exactly which changes get you there (cheaper models that are still good enough, prompt caching, batch pricing and routing). Every price links to its official source, and the maths is plain tested code, not an AI guess.

Built for Meterline (a fictional company for this assignment) as a lead-generation tool: teams with big, inefficient workloads can share their report or book a call.

- **Live:** https://llm-cost-optimizer-three.vercel.app
- **Demo video:** _add the link after recording_
- **Lighthouse (mobile, live site, 20 Dec 2026):** Performance 100, Accessibility 100, Best Practices 100, SEO 100

> **Note on report emails:** the live site sends email through Resend's free plan without a verified domain, so the "here is your report" email only reaches the account owner's inbox for now. Saving the report and the share link work for everyone.

## Screenshots

| | |
| --- | --- |
| ![Home page with a worked example](docs/screenshots/hero.jpg) | ![Describe it in your own words: the AI helper](docs/screenshots/ai-helper.jpg) |
| **Home:** the promise and a real worked example | **AI helper:** a description fills in the cards for review |
| ![The workload form](docs/screenshots/form.jpg) | ![The savings plan](docs/screenshots/savings-plan.jpg) |
| **The form:** four plain questions, the rest under Fine-tune | **Savings plan:** yearly saving, the bill line by line, Meterline |

![Where the savings come from](docs/screenshots/savings-chart.jpg)

## Quick start

Requirements: Node.js 24 and npm.

```bash
git clone https://github.com/Yash1927/llm-cost-optimizer.git
cd llm-cost-optimizer
npm ci
cp .env.example .env.local   # optional: everything works without it, with the AI helper and saving switched off
npm run dev                  # http://localhost:3000
```

Checks (the same ones CI runs):

```bash
npm run lint
npm run typecheck
npm test
npm run gen:docs   # regenerate PRICING_SOURCES.md, MODEL_TIERS.md and PROMPTS.md after changing prices, tiers or the prompt
```

### Environment variables

All optional. Without them the calculator works fully; the AI helper and saving/sharing show a clear "switched off" message instead.

| Variable | What it does |
| --- | --- |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | Any OpenAI-compatible chat API for the plain-English intake (for example Groq or OpenRouter). |
| `LLM_PRICE_INPUT_PER_M`, `LLM_PRICE_OUTPUT_PER_M` | That model's price per 1M tokens, used by the daily spend cap. |
| `LLM_DAILY_CAP_USD` | Daily AI budget. Default 2; the code never allows more than 5. |
| `IP_HASH_SALT` | Long random string; IPs are stored only as salted hashes. |
| `DATABASE_URL` | Neon Postgres connection string, for reports, leads and rate-limit counters. Create the tables with `psql "$DATABASE_URL" -f db/schema.sql`. |
| `RESEND_API_KEY`, `RESEND_FROM` | Sends the "here is your report" email. |
| `NEXT_PUBLIC_SITE_URL` | Public URL used in emails and link previews. |

### Deploy (Vercel)

1. Import the GitHub repo in Vercel (framework: Next.js, no build settings to change).
2. Add the environment variables above in Project Settings → Environment Variables.
3. Run `db/schema.sql` once against the Neon database.
4. Set a credit limit on the LLM API key in the provider's dashboard as a second wall behind the daily cap.

## Decisions

1. **The LLM only fills in the form; plain code does the maths.** Turning "40k chats a month, long system prompt" into token counts is where an LLM helps. Arithmetic is where it hurts. So the LLM's JSON must pass a Zod schema, every guess is marked "AI estimate" for review, and every number in a report comes from `lib/engine`, which is deterministic and tested. *Trade-off:* the intake can only describe what the schema allows, and anything unusual falls back to the manual form.
2. **Levers are applied in a fixed order, each on what the last one left.** Model, then routing, then caching, then batch, then Meterline's 20%. Caching is priced on the model you'll actually use, and the savings add up exactly to the total (a test proves it). *Trade-off:* the order decides how credit is split between levers. A different order would show different per-lever numbers for the same final bill.
3. **Quality per task from tests and human votes, not one index or hand-picked "good" models.** Each task type has its own score from task-specific tests by Artificial Analysis (FrontierCode, Terminal-Bench, AutomationBench, GDP.pdf and others) and blind user votes on the matching LMArena category, with every value, weight and rule in `MODEL_TIERS.md`. "Good enough" means within 10 points of the model you use today, switching provider has to save at least another 10% of the bill, and within 15% of the cheapest price we take the better model. *Trade-off:* the weights are a judgement call (written down and tested), and a few models have results on only part of the sources, so they are marked or left unrated. The first version used one overall index and price within a tier, so most coding workloads got the same model whatever the team used.
4. **The engine runs in the browser and again on the server.** Results are instant and update as you type. When you share, the server recalculates everything itself and stores the price date, so nobody can save fake numbers and a shared report never changes. *Trade-off:* the engine ships to the browser (loaded only when results are asked for, to keep the first load fast).
5. **Postgres for rate limits and the spend cap, instead of Redis.** One backend to run, and the limits hold across serverless instances. Each AI call reserves its worst-case cost before running, so bursts can't pass the cap. *Trade-off:* a database round-trip per guarded request, and a cap that is stricter than the real spend. At 10,000 reports a day, the counters would move to Redis (see `ARCHITECTURE.md`).

## More

`ARCHITECTURE.md` (system and data flow) · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `PROMPTS.md` · `TESTS.md` · `BUILD_LOG.md` · `GTM.md` · `UNIT_ECONOMICS.md` · `METRICS.md` · `LANDING_COPY.md`
