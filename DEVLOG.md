# Dev log

A short technical changelog, taken from the git history. The day-by-day story (hours, what I learned, where I got stuck) is in `BUILD_LOG.md`; this file lists what changed in the code each day.

## 2026-12-16
- Architecture plan: system diagram, data flow, lever order and LLM cost guards (`ARCHITECTURE.md`).

## 2026-12-17
- Scaffolded Next.js 16 with TypeScript, Tailwind, ESLint, Vitest and Zod.
- Price catalog for 19 models across six providers, each price with its official source and check date; `PRICING_SOURCES.md` and `MODEL_TIERS.md` generated from it, with a test that fails if they go stale.
- Cost engine with levers in a fixed order (model, routing, caching, batch/off-peak, then Meterline's 20%) and tests, including one proving the lever savings add up exactly to the total.
- CI: lint, type-check and tests on every push to `main`.
- Workload form with saved state, results page with headline numbers, savings waterfall and top-3 options per workload.
- Fixed the engine and the comparison table disagreeing: both now pick the lowest final cost.
- Redesign after a first-time user test: four plain questions up front, the rest under Fine-tune.
- Plain-English intake API: Zod-validated JSON, inferred fields marked, rate limit per hashed IP, daily spend cap that reserves worst-case cost, fallback to the form.
- Reports and leads in Neon Postgres, report email through Resend, public `/r/<id>` pages with Open Graph and X images.
- Raised the "Strong" bar so Claude Haiku stopped winning every good-enough workload.
- Cache writes counted only when the cache is cold; teams can say they already cache.
- Clear 503 instead of a crash when the database is unreachable; intake keeps a valid answer when the model names an unknown estimated field.
- Fixed the share page crash (a function passed into a client component).

## 2026-12-18
- Deployed to Vercel with Neon, Resend and the AI key; server functions moved to Singapore, next to the database.

## 2026-12-19
- Intake reads token totals ("50k tokens a day") and keeps a stated request count over a token total; one bad field falls back to a default instead of failing the whole answer.
- OpenAI request parameters fixed for the live model.
- Model picks rebuilt: a score per task from task-specific benchmarks and LMArena votes, "good enough" measured against the model the team uses today.

## 2026-12-20
- Build log: first user feedback.
