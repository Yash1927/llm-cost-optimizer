# Model tiers

Which models are good enough for which kind of work. The engine only suggests a model for a workload line when the model's tier for that task meets the line's quality requirement.

| Quality requirement | Tiers it accepts |
| --- | --- |
| Must stay frontier | Frontier |
| Good enough is fine | Frontier, Strong |
| Cheapest that works | Frontier, Strong, Basic |

This file is generated from `lib/catalog/tiers.ts` and `lib/catalog/benchmarks.ts` by `npm run gen:docs`.

## How a tier is decided

The main source is the [Artificial Analysis Intelligence Index v5.0.2](https://artificialanalysis.ai/leaderboards/models) ([method](https://artificialanalysis.ai/methodology/intelligence-benchmarking)), checked 2026-12-16. A 0-100 score combining nine hard evaluations, including agentic coding (Terminal-Bench 4.1, FrontierCode-AA 2.0) and knowledge work.

A model's score maps to a tier with fixed cut-offs. Coding and agentic work break first on weaker models, so they need higher scores:

| Task types | Frontier | Strong | Basic |
| --- | --- | --- | --- |
| Chat, Classification / extraction, Summarisation, RAG / Q&A | 57+ | 35+ | 10+ |
| Code generation, Agentic / multi-step | 57+ | 50+ | 35+ |

A score below Basic, or no score at all, means "not rated" (shown as –). The engine never suggests a model for a task it is not rated for. People can still pick it as the model they use today.

## Tiers by model

| Model | Provider | Index score | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic / multi-step |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | OpenAI | 64 | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| GPT-6.2 Sol | OpenAI | 57 | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| GPT-6.1 Terra | OpenAI | 51 | Strong | Strong | Strong | Strong | Strong | Strong |
| GPT-6 Luna | OpenAI | 28 | Basic | Basic | Basic | – | Basic | – |
| Claude Fable 5.2 | Anthropic | 65 | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| Claude Opus 5.5 | Anthropic | 59 | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| Claude Sonnet 5.5 | Anthropic | 55 | Strong | Strong | Strong | Strong | Strong | Strong |
| Claude Haiku 5.5 | Anthropic | 37 | Strong | Strong | Strong | Basic | Strong | Basic |
| Gemini 4 Carbon | Google | 60 | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| Gemini 4 Hydrogen | Google | 54 | Strong | Strong | Strong | Strong | Strong | Strong |
| Gemini 3.8 Flash | Google | judgement | Strong | Strong | Strong | Basic | Strong | Basic |
| Gemini 3.5 Flash-Lite | Google | 12 | Basic | Basic | Basic | – | Basic | – |
| Mistral Large 4 | Mistral | 26 | Basic | Basic | Basic | – | Basic | – |
| Mistral Small 4 | Mistral | 4 | – | – | – | – | – | – |
| Ministral 3 (3B) | Mistral | judgement | – | Basic | – | – | – | – |
| DeepSeek V4 Pro | DeepSeek | 23 | Basic | Basic | Basic | – | Basic | – |
| DeepSeek V4.1 Flash | DeepSeek | 41 | Strong | Strong | Strong | Basic | Strong | Basic |
| gpt-oss-120b | Groq | 4 | – | – | – | – | – | – |
| gpt-oss-20b | Groq | not scored | – | – | – | – | – | – |

## Judgement calls

These models have no Intelligence Index score but are too useful to leave out. Each one is placed by hand, with the reason written down.

### Gemini 3.8 Flash

Not on the Intelligence Index. On LMArena it scores 1,496, just above Gemini 4 Hydrogen (1,495), which is Strong, so it is Strong for language tasks. Google describes it as a model "for software engineering, autonomous agents", but with no coding score we keep it at Basic for code and agentic work.

Source: https://arena.ai/leaderboard/text, checked 2026-12-16.

### Ministral 3 (3B)

Not scored on the Intelligence Index. Mistral calls it "a tiny and efficient model", which fits simple, high-volume classification only.

Source: https://docs.mistral.ai/getting-started/models/models_overview/, checked 2026-12-16.

## Source for every placement

Cross-checks use the [LMArena text leaderboard (overall)](https://arena.ai/leaderboard/text): An Elo score from millions of blind human votes on chat answers. Page dated 15 December 2026.

- GPT-6.3 Astra: Intelligence Index 64 (GPT-6.3 Astra Max); LMArena 1549 (GPT-6.3 Astra (Max)) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- GPT-6.2 Sol: Intelligence Index 57 (GPT-6.2 Sol Max) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- GPT-6.1 Terra: Intelligence Index 51 (GPT-6.1 Terra Max) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- GPT-6 Luna: Intelligence Index 28 (GPT-6 Luna Max) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Claude Fable 5.2: Intelligence Index 65 (Claude Fable 5.2 Max); LMArena 1507 (Claude Fable 5.2 (Max)) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Claude Opus 5.5: Intelligence Index 59 (Claude Opus 5.5 Max); LMArena 1504 (Claude Opus 5.5 (High)) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Claude Sonnet 5.5: Intelligence Index 55 (Claude Sonnet 5.5 Max) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Claude Haiku 5.5: Intelligence Index 37 (Claude Haiku 5.5 Max) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Gemini 4 Carbon: Intelligence Index 60 (Gemini 4 Carbon High); LMArena 1528 (Gemini 4 Carbon (High)) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Gemini 4 Hydrogen: Intelligence Index 54 (Gemini 4 Hydrogen Xhigh); LMArena 1495 (Gemini 4 Hydrogen (xHigh)) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Gemini 3.8 Flash: judgement call (see above) — https://arena.ai/leaderboard/text — checked 2026-12-16
- Gemini 3.5 Flash-Lite: Intelligence Index 12 (Gemini 3.5 Flash-Lite) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Mistral Large 4: Intelligence Index 26 (Mistral Large 4 High) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Mistral Small 4: Intelligence Index 4 (Mistral Small 4 Reasoning) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- Ministral 3 (3B): judgement call (see above) — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-16
- DeepSeek V4 Pro: Intelligence Index 23 (DeepSeek V4 Pro 0813 Max); LMArena 1458 (DeepSeek-V4-Pro) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- DeepSeek V4.1 Flash: Intelligence Index 41 (DeepSeek V4.1 Flash 1214 Max) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- gpt-oss-120b: Intelligence Index 4 (gpt-oss-120b High) — https://artificialanalysis.ai/leaderboards/models — checked 2026-12-16
- gpt-oss-20b: no public benchmark score found, so it is not rated for any task

## Known limits

- One overall score is a blunt tool. Task-specific boards (SWE-bench, BFCL, Aider) did not list these models when we checked, so the Index is the most complete public ranking we found.
- Scores are for each model's best reasoning setting (Max or High). Those settings write more output tokens, so a cheap model can cost more than its price suggests. The engine uses the output tokens you enter.
- Tiers are a starting point. Before switching a production workload, run your own evals on a sample of real traffic.
