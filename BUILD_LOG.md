# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 1
**Shipped today:** Read the full brief twice and wrote ARCHITECTURE.md: the system diagram, the data flow from plain-English input to the shared report, the order the cost levers are applied in (model choice, routing, caching, batch, then Meterline's 20%) so savings are never counted twice, and the guards that keep LLM spend under the $5/day limit.
**Learned:** Prompt caching is not one rule. Each provider has its own minimum cacheable size, write cost and cache lifetime, so caching has to be calculated per model, and only on the model the user will actually run.
**Stuck on:** Finding three people who pay for LLM APIs for the customer conversations. Starting outreach tomorrow.
**Tomorrow:** Check every price on the official pricing pages, build the typed pricing catalog and PRICING_SOURCES.md, draft MODEL_TIERS.md with sources, set up Next.js with TypeScript, tests and CI, and start the cost engine with tests.
**Assumption:** The brief says the deadline is release date + 6 days. Internshala shows 21 Dec 2026, so I am treating 21 Dec 2026, 11:59 PM IST as the deadline.

## Day 2 — 2026-12-17
**Hours worked:** 12
**Shipped today:** The price catalog: 19 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq (open-weight gpt-oss), each price copied from the official page with its URL and check date. Quality tiers per task type from the Artificial Analysis Intelligence Index, with written cut-offs and two judgement calls for models that have no score. The cost engine: model choice, routing, caching and batch/off-peak in a fixed order, then Meterline's flat 20%. 18 engine tests, including one that proves the lever savings add up exactly to the total. PRICING_SOURCES.md and MODEL_TIERS.md are generated from the catalog, and a test fails if they go stale. CI runs lint, typecheck and tests on every push to main. Then the first version of the site: a workload form with several lines, saved in the browser so a reload loses nothing, and an example workload to start from. The results page has the three headline numbers, a chart of what each saving step takes off in order, an honest verdict (Meterline shown prominently above $1,000 a month of savings), and for each workload the recommended model, a one-sentence reason, the routing split and the top 3 options. While building the comparison table I found the engine picked models by base price but the table ranked them after caching and batch, so the table could show a cheaper model than the one we recommend. Both now use the same rule: the lowest final cost wins. Late in the day I redesigned the whole site after a first-time user test (below): a dark hero with a worked example, a three-step explainer, a form of four plain questions, a dark results dashboard and an FAQ. In the evening, the rest of the MVP: the plain-English intake (an LLM fills in the cards, its JSON must pass a Zod schema, every guess is marked "AI estimate" for review, and any failure falls back to the form), with a rate limit per hashed IP and a daily spend cap that reserves each call's worst-case cost and can never exceed $5. Then saving and sharing: reports and leads in Neon Postgres (emails kept out of public reports), the report email through Resend, public /r/<id> pages with a savings preview image for X and LinkedIn. Mobile Lighthouse went from 80 to 91 for performance (100 for accessibility, best practices and SEO) after loading the engine only on demand. Docs: README, ARCHITECTURE, TESTS (44 tests), PROMPTS, GTM, UNIT_ECONOMICS, METRICS, LANDING_COPY and a RETRO draft.
**Learned:** Batch and cache discounts do not combine the same way everywhere. Anthropic and OpenAI say they stack, Groq says they do not, and Google and Mistral do not say, so for those we only take the larger discount. DeepSeek has no batch API at all; it is half price outside 35 peak hours a week, so "can wait 24 hours" there means moving to off-peak. Some prices also change on dates already announced (Gemini 3.8 Flash doubles on 1 January 2027), so the engine prices everything for a given date. And from watching someone use the first version cold: they did not know what the tool did, what to fill in, or who Meterline was. Token counts, prefix share and routing on one screen was too much. Now only model, task, volume and quality are asked up front; the rest sits under an optional Fine-tune section with defaults filled in. Also: a rule can be consistent and still wrong. With a 35-point bar for "Strong", Claude Haiku (37, half the top score) won almost every good-enough workload; the bar is now 45 and a test guards it.
**Stuck on:** Task-specific benchmarks (SWE-bench, BFCL, Aider) do not list most of these models yet, so tiers rest on one overall index plus LMArena as a cross-check. The limits are written in MODEL_TIERS.md. Still lining up the three customer conversations.
**Tomorrow:** Deploy to Vercel with the Neon database, Resend and an AI key with a provider-side credit limit; test the intake with real, messy descriptions and write up what broke; hold the three customer conversations; record the demo video.
**Assumptions:** Google's implicit cache lives 60 minutes (Google only promises best effort up to 24 hours). Mistral's cache lives 5 minutes, and Groq caches prompts from 1,024 tokens, because neither page says. 30% of requests are easy enough to route to a small model, from the RouteLLM paper (arxiv.org/abs/2406.18665). DeepSeek traffic is spread evenly over the week.


## Day 3 — 2026-12-18
**Hours worked:** 5
**Shipped today:** Put TokenTrim live on Vercel. Added the environment variables for Neon, Resend and the OpenAI key for the AI helper, and kept the server code in Singapore so it sits next to the database instead of calling it from the US. Then tried the whole flow on the live site like a first-time visitor: described a workload in plain English, checked the cards it filled, looked at the savings, made a share link and opened it in another browser to see the public report and its preview image.
**Learned:** The "database not set up" error I kept seeing at home was never the code. My internet provider's DNS refuses to look up neon.tech, while Vercel's servers find it fine. Checking the same thing from a second network would have saved me an hour.
**Stuck on:** Emails only reach my own inbox for now, because Resend's test sender can't email other people. Sending to visitors needs a verified domain. Also still lining up the three customer conversations.
**Tomorrow:** Run Lighthouse on the live URL and put the URL in the README. Hold the first customer conversations and fix whatever they show me. Rewrite the retro in my own words.


## Day 4 — 2026-12-19
**Hours worked:** 4
**Shipped today:** Fixed the AI helper. It can now read a token total like "50k tokens a day", and one wrong field no longer throws away the whole answer; only that field falls back to a default. A request count the user gives now always wins over a token total. Then fixed a bigger problem: the tool kept recommending the same model. Every coding workload on "good enough" got GPT-6.1 Terra, whatever model the team used. Now each model gets its own score for each task, from task-specific benchmarks and real user votes on LMArena, and "good enough" means close to the model you use today. Updated MODEL_TIERS.md, ARCHITECTURE.md, README and TESTS.md to match.
**Learned:** A rule can look fair and still give the same answer every time. Picking a tier from one overall score and then the cheapest model in it meant one model won almost every task.
**Stuck on:** A few models don't have results on every benchmark, so their scores rest on fewer sources and are marked in MODEL_TIERS.md.
**Tomorrow:** Talk to users about the estimates and fix what they find.


## Day 5 — 2026-12-20
**Hours worked:** 4
**Shipped today:** Got feedback from users on TokenTrim. They found the estimates mostly accurate as a rough guide. Input costs were close, but output tokens and cache savings went up and down a little from their real bills. I also ran TalkMate through it, and the estimate came within about 20% of TalkMate's real cost.
**Learned:** Users liked the rough estimate, but the most common ask was for the tool to go further: watch their usage on its own and act to cut cost, like turning on caching, and keep improving its picks over time.
**Stuck on:** Output tokens and cache hits are the hardest part to guess from a short description, so that's where the estimates drift most.
**Tomorrow:** Record the demo video, add its link and submit.


## Day 6 — 2026-12-21
**Hours worked:** 5
**Shipped today:** Made the demo video: a 2-minute narrated screen recording that goes from a plain-English description to the savings plan, the reason behind each workload's pick, and a share link. Uploaded it to YouTube and added the link to the README, then checked every required file against the brief once more.
**Learned:** People decide in the first few seconds whether to keep watching, so the demo opens on a real monthly bill being cut in half instead of a logo or an intro.
**Stuck on:** Report emails still only reach my own inbox, because the sending domain isn't verified in Resend yet. Saving and sharing work for everyone.
**Tomorrow:** Submit the repo, live URL and form before 11:59 PM IST.