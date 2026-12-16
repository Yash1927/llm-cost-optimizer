# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 1
**Shipped today:** Read the full brief twice and wrote ARCHITECTURE.md: the system diagram, the data flow from plain-English input to the shared report, the order the cost levers are applied in (model choice, routing, caching, batch, then Meterline's 20%) so savings are never counted twice, and the guards that keep LLM spend under the $5/day limit.
**Learned:** Prompt caching is not one rule. Each provider has its own minimum cacheable size, write cost and cache lifetime, so caching has to be calculated per model, and only on the model the user will actually run.
**Stuck on:** Finding three people who pay for LLM APIs for the customer conversations. Starting outreach tomorrow.
**Tomorrow:** Check every price on the official pricing pages, build the typed pricing catalog and PRICING_SOURCES.md, draft MODEL_TIERS.md with sources, set up Next.js with TypeScript, tests and CI, and start the cost engine with tests.
**Assumption:** The brief says the deadline is release date + 6 days. Internshala shows 21 Dec 2026, so I am treating 21 Dec 2026, 11:59 PM IST as the deadline.

## Day 2 — 2026-12-17
**Hours worked:** 2
**Shipped today:** The price catalog: 18 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq (open-weight gpt-oss), each price copied from the official page with its URL and check date. Quality tiers per task type from the Artificial Analysis Intelligence Index, with written cut-offs and two judgement calls for models that have no score. The cost engine: model choice, routing, caching and batch/off-peak in a fixed order, then Meterline's flat 20%. 17 engine tests, including one that proves the lever savings add up exactly to the total. PRICING_SOURCES.md and MODEL_TIERS.md are generated from the catalog, and a test fails if they go stale. CI runs lint, typecheck and tests on every push to main.
**Learned:** Batch and cache discounts do not combine the same way everywhere. Anthropic and OpenAI say they stack, Groq says they do not, and Google and Mistral do not say, so for those we only take the larger discount. DeepSeek has no batch API at all; it is half price outside 35 peak hours a week, so "can wait 24 hours" there means moving to off-peak. Some prices also change on dates already announced (Gemini 3.8 Flash doubles on 1 January 2027), so the engine prices everything for a given date.
**Stuck on:** Task-specific benchmarks (SWE-bench, BFCL, Aider) do not list most of these models yet, so tiers rest on one overall index plus LMArena as a cross-check. The limits are written in MODEL_TIERS.md. Still lining up the three customer conversations.
**Tomorrow:** Build the workload form (several lines, saved across reloads) and the results page: the three headline numbers, a per-line breakdown with a one-sentence reason, the top 3 models per line and a chart of what each lever saves.
**Assumptions:** Google's implicit cache lives 60 minutes (Google only promises best effort up to 24 hours). Mistral's cache lives 5 minutes, and Groq caches prompts from 1,024 tokens, because neither page says. 30% of requests are easy enough to route to a small model, from the RouteLLM paper (arxiv.org/abs/2406.18665). DeepSeek traffic is spread evenly over the week.
