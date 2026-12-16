# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 1
**Shipped today:** Read the full brief twice and wrote ARCHITECTURE.md: the system diagram, the data flow from plain-English input to the shared report, the order the cost levers are applied in (model choice, routing, caching, batch, then Meterline's 20%) so savings are never counted twice, and the guards that keep LLM spend under the $5/day limit.
**Learned:** Prompt caching is not one rule. Each provider has its own minimum cacheable size, write cost and cache lifetime, so caching has to be calculated per model, and only on the model the user will actually run.
**Stuck on:** Finding three people who pay for LLM APIs for the customer conversations. Starting outreach tomorrow.
**Tomorrow:** Check every price on the official pricing pages, build the typed pricing catalog and PRICING_SOURCES.md, draft MODEL_TIERS.md with sources, set up Next.js with TypeScript, tests and CI, and start the cost engine with tests.
**Assumption:** The brief says the deadline is release date + 6 days. Internshala shows 21 Dec 2026, so I am treating 21 Dec 2026, 11:59 PM IST as the deadline.
