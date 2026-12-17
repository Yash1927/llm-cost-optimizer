# Tests

49 automated tests in 5 files, run with [Vitest](https://vitest.dev). CI runs them on every push to `main` (`.github/workflows/ci.yml`), together with lint and type-check.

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

- **At least 5 tests on the cost engine:** 22, in `tests/engine/engine.test.ts`.
- **One that proves levers are not double-counted:** *"lever savings add up exactly to the total saving, and none is negative"*.
- **At least 2 on validating LLM output:** 6, under "LLM output validation" in `tests/intake/intake.test.ts`.

## `tests/engine/engine.test.ts`: the cost engine (22)

| Test | What it proves |
| --- | --- |
| current cost › multiplies tokens by the published per-token prices | Today's cost is requests × (input tokens × input price + output tokens × output price), checked by hand: Sonnet 5.5, 10,000 requests, 1,000 in / 200 out = $40. |
| model lever › picks the cheapest model whose tier meets the requirement for the task | For code at "good enough", the pick is GPT-6.1 Terra (Strong for code, cheapest that qualifies). |
| model lever › stays with the current provider when asked to | "Stay with my current provider" keeps the pick inside Anthropic. |
| model lever › never recommends a more expensive model | The model step never adds cost. |
| model comparison › never lists a cheaper option than the one it recommends | The top-3 table and the recommendation come from one list, so the table can't contradict the pick. |
| caching lever › does nothing when the repeated prefix is shorter than the provider's minimum | Gemini only caches prompts of 4,096+ tokens; a 2,000-token prefix gets no discount. |
| caching lever › is worked out on the recommended model, not the one being replaced | Caching savings use the new model's cache prices, never the old one's. |
| waiting lever › halves the cost of waiting requests when batch and cache discounts stack (Anthropic) | Anthropic says the discounts combine, so batch halves the already-cached cost. |
| waiting lever › gives waiting requests only the bigger discount when the provider says they do not stack (Groq) | Groq says they don't stack, so only the larger discount applies. |
| waiting lever › moves DeepSeek's waiting requests off-peak instead of to a batch API | DeepSeek has no batch API; waiting requests use its off-peak price instead. |
| routing lever › sends the easy share of requests to the cheapest suitable model | 30% of requests go to the cheapest rated model; the routed cost is checked against a hand calculation. |
| routing lever › does nothing when the user turns it off | The routing switch is respected. |
| **no double counting › lever savings add up exactly to the total saving, and none is negative** | Over four mixed lines, the model, routing, caching and batch savings sum exactly to (today − new bill), and each is ≥ 0. |
| no double counting › applies Meterline's 20% only to the bill left after the team's own changes | Meterline's discount is 20% of the new bill, not of today's. |
| prices that change on a known date › uses Gemini 3.8 Flash's doubled price from 1 January 2027 | Announced price changes apply from their date. |
| verdict › says honestly when there is little to save | A tiny workload gets the "already lean" verdict. |
| verdict › keeps a cheap model below the user's bar without claiming it meets the bar | If every model that meets the bar costs more, the line stays put and the reason says so honestly. |
| verdict › flags big savings so Meterline can be shown prominently | Savings over $1,000 a month get the prominent Meterline card. |
| quality bar › never suggests a Basic-rated model when the user asked for good enough | Across all six task types, "good enough" only ever gets Frontier or Strong models. |
| quality bar › warns in the comparison when an option is rated below today's model | Lower-rated options carry a "test it on real traffic first" note. |
| caching › counts a cache write only when the cache has gone cold | Writes follow e^(−rate × cache lifetime): about 237 a month for TalkMate's Maya instead of 720, nearly every request at very low volume, and at least one. |
| caching › puts an existing cache discount in today's bill and counts no caching saving | With "We already cache this prompt" on, today's bill includes caching, the caching saving is 0, and the savings still add up with none negative. |

## `tests/intake/intake.test.ts`: the plain-English intake and its guards (11)

| Test | What it proves |
| --- | --- |
| **LLM output validation** › turns a valid answer into form lines, filling gaps with marked defaults | A valid answer becomes form cards; fields the LLM left blank get defaults and are marked as AI estimates. |
| **LLM output validation** › rejects an answer that is not JSON and falls back to the form | Chatty, non-JSON output is refused with the `invalid_output` message. |
| **LLM output validation** › rejects models we do not price, unknown tasks and impossible numbers | Unknown model ids, unknown task types, shares above 100%, negative counts and empty answers all fail the schema. |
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
| MODEL_TIERS.md | The file matches the tiers and benchmark scores in code. |
| PROMPTS.md | The file matches the prompt actually sent to the LLM. |
