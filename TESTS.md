# Tests

64 automated tests in 5 files, run with [Vitest](https://vitest.dev). CI runs them on every push to `main` (`.github/workflows/ci.yml`), together with lint and type-check.

## How to run

```bash
npm ci
npm test                      # all tests, once
npx vitest run tests/engine   # one folder
npm run test:watch            # re-run on save
npx vitest list               # print every test name
```

No API keys or database are needed: the LLM is replaced by a fake `fetch`, the database by an in-memory fake, and the rate-limit store by an in-memory counter.

What the brief asks for, and where it is:

- **At least 5 tests on the cost engine:** 34, in `tests/engine/engine.test.ts`.
- **One that proves levers are not double-counted:** *"lever savings add up exactly to the total saving, and none is negative"*.
- **At least 2 on validating LLM output:** 9, under "LLM output validation" in `tests/intake/intake.test.ts`.

## `tests/engine/engine.test.ts`: the cost engine (34)

| Test | What it proves |
| --- | --- |
| current cost › multiplies tokens by the published per-token prices | Today's cost is requests × (input tokens × input price + output tokens × output price), checked by hand: Sonnet 5.5, 10,000 requests, 1,000 in / 200 out = $40. |
| model lever › picks on the task's own evidence, not on price within a coarse tier | From Claude Fable 5.2 on code at "good enough", the bar is 83.2; GPT-6.1 Terra (82.9) misses it, so the pick is Claude Sonnet 5.5 (88.6). The old engine picked Terra. |
| model lever › sets the good-enough bar from today's model, so stronger teams get stronger picks | The bar from GPT-6.3 Astra is higher than from GPT-6.2 Sol, and three different starting models get three different picks. |
| model lever › only moves to another provider when it saves clearly more than staying | With a $1,000 bill, a model from another provider must beat the best same-provider option by more than the $100 switching allowance. |
| model lever › pays a little more for a clearly better model, except when the user asked for the cheapest | Within 15% of the cheapest price the higher-scoring model wins; "cheapest that works" always takes the cheapest. |
| model lever › stays with the current provider when asked to | "Stay with my current provider" keeps the pick inside Anthropic. |
| model lever › never recommends a more expensive model | The model step never adds cost. |
| model comparison › includes the pick at the cost the result uses, lists options cheapest first, and never the same model twice | The top-3 table and the recommendation come from one list and agree, and the table reads cheapest first. |
| never costs more than staying › never recommends a plan that costs more than staying on the current model with the cheaper settings | Over 4 workload shapes, all 19 models, 6 tasks and 3 quality bars (1,368 lines), the pick never costs more than keeping today's model with caching, routing and batch applied. |
| never costs more than staying › keeps a model below the user's bar when everything that meets the bar costs more than staying | GPT-6.2 Sol on chat stays at $307 instead of Gemini 4 Hydrogen at $349 (Hydrogen can't cache a 2,100-token prefix), and the reason and the comparison say so. |
| model comparison › offers real alternatives: a cheaper option only ever comes with a lower score | The pick is best value: an option can be cheaper only if it scores lower. |
| model comparison › can show a cheaper model just under the bar, but never picks it | GPT-6.1 Terra (82.9) is shown next to GPT-6.2 Sol on code, marked "Just below the bar", and not picked. |
| quality scores › are weighted averages of each task's own sources, and only exist with enough evidence | Every score equals the weighted average of its sources, with at least 60% of the weight covered. |
| quality scores › leaves a model unrated instead of guessing when the sources have no results for it | Ministral 3 (3B) has no votes and near-zero test results, so it is not rated. |
| quality scores › rate different models best for different tasks | No single model leads every task. |
| caching lever › does nothing when the repeated prefix is shorter than the provider's minimum | Gemini only caches prompts of 4,096+ tokens; a 2,000-token prefix gets no discount. |
| caching lever › is worked out on the recommended model, not the one being replaced | Caching savings use the new model's cache prices, never the old one's. |
| waiting lever › halves the cost of waiting requests when batch and cache discounts stack (Anthropic) | Anthropic says the discounts combine, so batch halves the already-cached cost. |
| waiting lever › gives waiting requests only the bigger discount when the provider says they do not stack (Groq) | Groq says they don't stack, so only the larger discount applies. |
| waiting lever › moves DeepSeek's waiting requests off-peak instead of to a batch API | DeepSeek has no batch API; waiting requests use its off-peak price instead. |
| routing lever › sends the easy share of requests to the cheapest suitable model from the same provider | 30% of requests go to the cheapest suitable model; the routed cost is checked against a hand calculation. |
| routing lever › never sends a frontier line's easy requests below good enough | "Must stay frontier" routes only to same-provider models that pass "good enough" (Opus 5.5 to Sonnet 5.5, never Haiku 5.5). |
| routing lever › does nothing when the user turns it off | The routing switch is respected. |
| **no double counting › lever savings add up exactly to the total saving, and none is negative** | Over four mixed lines, the model, routing, caching and batch savings sum exactly to (today − new bill), and each is ≥ 0. |
| no double counting › applies Meterline's 20% only to the bill left after the team's own changes | Meterline's discount is 20% of the new bill, not of today's. |
| prices that change on a known date › uses Gemini 3.8 Flash's doubled price from 1 January 2027 | Announced price changes apply from their date. |
| verdict › says honestly when there is little to save | A tiny workload gets the "already lean" verdict. |
| verdict › keeps a cheap model below the user's bar without claiming it meets the bar | If every model that meets the bar costs more, the line stays put and the reason says so honestly. |
| verdict › flags big savings so Meterline can be shown prominently | Savings over $1,000 a month get the prominent Meterline card. |
| quality bar › never suggests a Basic-rated model, or one more than 10 points below today's, when the user asked for good enough | Across all six task types and three starting models. |
| quality bar › only offers frontier-band models when the user must stay frontier | Any switch on "must stay frontier" is to a Frontier-band model. |
| quality bar › warns in the comparison when an option scores below today's model | Lower-scoring options carry a "test it on real traffic first" note. |
| caching › counts a cache write only when the cache has gone cold | Writes follow e^(−rate × cache lifetime): about 237 a month for TalkMate's Maya instead of 720, nearly every request at very low volume, and at least one. |
| caching › puts an existing cache discount in today's bill and counts no caching saving | With "We already cache this prompt" on, today's bill includes caching, the caching saving is 0, and the savings still add up with none negative. |

## `tests/intake/intake.test.ts`: the plain-English intake and its guards (14)

| Test | What it proves |
| --- | --- |
| **LLM output validation** › turns a valid answer into form lines, filling gaps with marked defaults | A valid answer becomes form cards; fields the LLM left blank get defaults and are marked as AI estimates. |
| **LLM output validation** › rejects an answer that is not JSON and falls back to the form | Chatty, non-JSON output is refused with the `invalid_output` message. |
| **LLM output validation** › rejects unknown tasks and empty answers | A task type outside the six, or an answer with no lines, fails the schema. |
| **LLM output validation** › turns a model we do not price or an impossible number into a marked default, not a failed answer | An unknown model id, a share above 100% or a negative count becomes a default marked as an AI estimate, and the rest of the answer is kept. |
| **LLM output validation** › turns a monthly token total into a request count and marks it as an estimate | "1.5M tokens a month" with 40k in and 10k out per request becomes 30 requests, marked as estimated. |
| **LLM output validation** › keeps a request count the visitor gave even when a token total is also given | A stated request count always wins over a token total. |
| **LLM output validation** › accepts numbers written as strings and rounds counts | `"40000"` is read as 40,000 and 2,999.6 tokens becomes 3,000. |
| **LLM output validation** › drops unknown names from the estimated-fields list instead of rejecting a good answer | A real failure from live testing: an unknown name in `inferred` no longer throws away an otherwise valid answer. |
| **LLM output validation** › reports a timeout instead of hanging | A model that never answers is cut off at 8 seconds with the `timeout` message. |
| guards › works with the AI switched off | With no key set, the endpoint answers `ai_off` and the form still works. |
| guards › fails closed: if the rate limit or budget cannot be checked, the model is never called | If the database behind the counters is unreachable, the AI is not called and the visitor gets a message. |
| guards › rejects descriptions that are too short or too long | Input must be 10 to 2,000 characters. |
| guards › rate-limits one visitor after 5 calls in 10 minutes | The 6th call from one hashed IP is refused; another IP is not affected. |
| guards › stops calling the model once the daily spend cap would be passed, and never allows more than $5 | Spend reservations stop at the cap, and a configured cap above $5 is clamped to $5. |

## `tests/leads/leads.test.ts`: saving reports and capturing leads (5)

| Test | What it proves |
| --- | --- |
| saving reports › saves a valid workload and returns a public link with an unguessable id | The report is stored and the link has a random 10-character id. |
| saving reports › rejects an invalid workload and says so when the database is not set up | Bad input gets 400; no database gets a clear 503 instead of a crash. |
| when the database is unreachable › answers with a clear 503 instead of crashing | A network or database failure becomes a clear message, not a blank error. |
| lead capture › stores the lead, keeps it out of the public report and emails the report link | The email and company are written only to `leads`, never to `reports`, and the email contains the report link. |
| lead capture › rejects a bad email, and quietly drops bots that fill in the hidden field | Invalid emails get 400; honeypot submissions get a success reply and nothing is stored. |

## `tests/workload/workload.test.ts`: form helpers and the shared schema (8)

| Test | What it proves |
| --- | --- |
| number input › reads the ways people type big numbers | "1,000,000", "250k", "1.5m", "2 000" and "3B" are all understood. |
| number input › rejects anything that is not a plain positive number | Empty text, words, negatives and "$100" are refused. |
| number input › shows cents only for small amounts | $12,400 has no cents; $3.30 does. |
| task defaults › updates token sizes when the person has not typed their own | Changing the task updates token sizes that were still the defaults. |
| task defaults › never overwrites numbers the person typed | Typed numbers always win. |
| workload schema › accepts the example workload | The home page example is valid. |
| workload schema › rejects unknown models, shares outside 0-100% and oversized prompts | The schema that guards saved data, LLM output and API bodies refuses bad values. |
| workload schema › rejects an empty workload and more than ten lines | 1 to 10 workload lines. |

## `tests/docs/docs.test.ts`: generated docs stay true (3)

| Test | What it proves |
| --- | --- |
| PRICING_SOURCES.md | The file matches the price list in code. If a price changes without `npm run gen:docs`, CI fails. |
| MODEL_TIERS.md | The file matches the quality scores, weights, rules and evidence in code. |
| PROMPTS.md | The file matches the prompt actually sent to the LLM. |
