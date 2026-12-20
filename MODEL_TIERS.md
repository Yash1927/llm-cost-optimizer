# Model tiers

How good each model is at each kind of work, and how the engine uses that to pick a model. Every score comes from public, task-specific tests and blind votes by real users, never from price and never from one overall index.

This file is generated from `lib/catalog/benchmarks.ts`, `lib/catalog/tiers.ts` and `lib/engine/constants.ts` by `npm run gen:docs`.

## How a score is worked out

1. **Evidence per task.** Each kind of work uses the sources that test it, plus human votes where they exist:

| Task | Sources and weights |
| --- | --- |
| Chat | LMArena text, Multi-Turn category 60%, AA-Omniscience v1.1 accuracy 20%, AA-Omniscience v1.1 non-hallucination rate 20% |
| Classification / extraction | LMArena text, Instruction Following category 45%, GDP.pdf v1.1 35%, AA-Omniscience v1.1 non-hallucination rate 20% |
| Summarisation | LMArena text, Longer Query category 35%, MLCR-AA 25%, GDP.pdf v1.1 25%, AA-Omniscience v1.1 non-hallucination rate 15% |
| Code generation | FrontierCode-AA 2.0 40%, Terminal-Bench 4.1 30%, LMArena text, Coding category 30% |
| RAG / Q&A | GDP.pdf v1.1 35%, LMArena text, Longer Query category 30%, MLCR-AA 20%, AA-Omniscience v1.1 non-hallucination rate 15% |
| Agentic / multi-step | Terminal-Bench 4.1 35%, AutomationBench-AA 35%, AA-Briefcase v1.1 30% |

2. **One scale.** Each result becomes 0-100 against the best model in this list: a pass rate is shown as a share of the best pass rate, and an Elo rating as twice the chance of beating the best model in a head-to-head (the best scores 100, a model 190 Elo points behind scores 50).
3. **Enough evidence.** A model is rated for a task only when sources carrying at least 60% of the weight have a result for it. The score is then the weighted average of the results it has. Scores built on part of the weight are marked \*.
4. **Tiers** are bands below the best score for the task: Frontier within 5 points, Strong within 15, Basic within 35. Further below, or without enough evidence, a model is not rated (–) and never suggested.

## How the engine picks a model

| Quality requirement | A model qualifies when its score for the task is at least |
| --- | --- |
| Must stay frontier | the best score minus 5 (Frontier band) |
| Good enough is fine | your current model's score minus 10, and never below the Strong band |
| Cheapest that works | the best score minus 35 (Basic band) |

Among the models that qualify and cost less than today's:

- **Switching provider has a cost.** A model from another provider is treated as costing 10% of today's bill more, so it has to save clearly more than staying. The cost we show is never changed by this.
- **Best value, not just cheapest.** Unless you chose "Cheapest that works", we take the highest-scoring model that costs at most 15% more than the cheapest one.
- **Never dearer than staying.** No pick costs more than keeping your current model with the cheaper settings. If your model is below your bar and every model that meets it costs more than that, we keep yours, say so, and show the dearer option that meets the bar.
- **Routing respects the bar.** Easy requests go one step down at most, to a model from the same provider: "Must stay frontier" routes only to models that would pass "Good enough is fine", and other lines only to models rated at least Basic.
- **The top 3 are real alternatives:** the pick, the highest-rated option that still costs less than today, the best option that keeps your provider (or the cheapest option), then other models that meet the bar, then your current model. When fewer qualify, a cheaper model within 5 points of the bar is shown and marked as below it. The table lists them cheapest first.

## Scores by model

| Model | Provider | Chat | Classification / extraction | Summarisation | Code generation | RAG / Q&A | Agentic / multi-step |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | OpenAI | 84.1 Strong | 87.0 Strong | 88.3 Frontier | 98.2 Frontier | 88.7 Frontier | 92.5 Frontier |
| GPT-6.2 Sol | OpenAI | 60.6 Basic | 72.3 Basic | 74.2 Strong | 84.2 Strong | 76.2 Strong | 74.6 Basic |
| GPT-6.1 Terra | OpenAI | 64.4 Basic | 76.9 Basic | 74.2 Strong | 82.9 Basic | 76.2 Strong | 61.4 Basic |
| GPT-6 Luna | OpenAI | 47.1 (below Basic) | 60.6 Basic | 59.2 Basic | 45.5 (below Basic) | 61.5 Basic | 29.3 (below Basic) |
| Claude Fable 5.2 | Anthropic | 72.1 Basic | 78.5 Basic | 83.6 Frontier | 92.1 Strong | 83.5 Strong | 93.5 Frontier |
| Claude Opus 5.5 | Anthropic | 77.6 Strong | 82.5 Strong | 76.7 Strong | 93.2 Frontier | 77.2 Strong | 86.5 Strong |
| Claude Sonnet 5.5 | Anthropic | 67.3 Basic | 81.6 Strong | 83.9 Frontier | 88.6 Strong | 84.4 Frontier | 92.9 Frontier |
| Claude Haiku 5.5 | Anthropic | 55.2 (below Basic) | 68.7 Basic | 69.3 Basic | 64.6 Basic | 70.0 Basic | 48.6 (below Basic) |
| Gemini 4 Carbon | Google | 91.0 Frontier | 94.5 Frontier | 82.1 Strong | 92.1 Strong | 83.5 Strong | 81.6 Strong |
| Gemini 4 Hydrogen | Google | 81.0 Strong | 88.5 Strong | 78.6 Strong | 82.6 Basic | 79.6 Strong | 76.1 Basic |
| Gemini 3.8 Flash | Google | 72.2 Basic | 74.2\* Basic | 58.1\* Basic | 49.1 (below Basic) | 58.6\* Basic | 17.6\* (below Basic) |
| Gemini 3.5 Flash-Lite | Google | 63.0 Basic | 70.0\* Basic | 55.1\* Basic | 26.3 (below Basic) | 56.6\* Basic | 14.6 (below Basic) |
| Mistral Large 4 | Mistral | 58.1 Basic | 68.4 Basic | 59.9 Basic | 45.3 (below Basic) | 61.6 Basic | 41.1 (below Basic) |
| Mistral Small 4 | Mistral | – | – | 9.9\* (below Basic) | 0.0\* (below Basic) | 8.9\* (below Basic) | 0.4 (below Basic) |
| Ministral 3 (3B) | Mistral | – | – | – | – | – | 0.3 (below Basic) |
| DeepSeek V4 Pro | DeepSeek | 54.1 (below Basic) | 52.2\* (below Basic) | – | 42.4 (below Basic) | – | 31.4 (below Basic) |
| DeepSeek V4.1 Flash | DeepSeek | – | – | 68.5\* Basic | 67.6\* Basic | 69.9\* Basic | 75.5 Basic |
| gpt-oss-120b | Groq | – | 25.1 (below Basic) | 19.5 (below Basic) | 0.0\* (below Basic) | 18.2 (below Basic) | 0.1 (below Basic) |
| gpt-oss-20b | Groq | – | – | – | – | – | 0.1 (below Basic) |
| *Best in list* | | 91.0 | 94.5 | 88.3 | 98.2 | 88.7 | 93.5 |

## The evidence

Every value below was copied from its source on 2026-12-19. A dash means the source had no result for that model; we never fill one in by hand.

- **FrontierCode-AA 2.0** (Artificial Analysis, test, pass rate): 132 changes to real open-source repositories, graded on whether a maintainer would merge them. https://artificialanalysis.ai/evaluations/frontiercode-2-0
- **Terminal-Bench 4.1** (Artificial Analysis, test, pass rate): 66 multi-step tasks in a real terminal (software, ML, security), each passed or failed by a test suite. https://artificialanalysis.ai/evaluations/terminalbench-4-1
- **AutomationBench-AA** (Artificial Analysis, test, pass rate): 100 multi-step business workflows calling Gmail, Sheets, Salesforce, Slack and other APIs; any guardrail violation scores zero. https://artificialanalysis.ai/evaluations/automationbench-aa
- **AA-Briefcase v1.1** (Artificial Analysis, test, Elo): 91 long knowledge-work tasks (memos, spreadsheets, decks) from thousands of input files, graded by rubric and head-to-head comparison. https://artificialanalysis.ai/evaluations/aa-briefcase
- **GDP.pdf v1.1** (Artificial Analysis (benchmark by Surge AI), test, pass rate): 100 professional questions about one long PDF each; an attempt passes only if it meets every grading criterion. https://artificialanalysis.ai/evaluations/gdp-pdf
- **MLCR-AA** (Artificial Analysis (benchmark by Wisedocs), test, pass rate): Reasoning over long, fragmented records of 25,000 to 64,000 tokens; passes when complete and free of contradictions with the record. https://artificialanalysis.ai/evaluations/mlcr-aa
- **AA-Omniscience v1.1 accuracy** (Artificial Analysis, test, pass rate): Share of business-domain factual questions answered correctly. https://artificialanalysis.ai/evaluations/omniscience
- **AA-Omniscience v1.1 non-hallucination rate** (Artificial Analysis, test, pass rate): How often the model says it does not know instead of making up an answer, when it does not know. https://artificialanalysis.ai/evaluations/omniscience
- **LMArena text, Coding category** (LMArena, blind user votes, Elo): Blind head-to-head votes by real users on coding prompts. Leaderboard published 18 December 2026. https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset
- **LMArena text, Multi-Turn category** (LMArena, blind user votes, Elo): Blind votes on conversations of several turns, the closest match to assistants and support bots. Published 18 December 2026. https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset
- **LMArena text, Instruction Following category** (LMArena, blind user votes, Elo): Blind votes on prompts with explicit format and content rules. Published 18 December 2026. https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset
- **LMArena text, Longer Query category** (LMArena, blind user votes, Elo): Blind votes on long prompts (pasted documents, long context). Published 18 December 2026. https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset

| Model | FrontierCode-AA 2.0 | Terminal-Bench 4.1 | AutomationBench-AA | AA-Briefcase v1.1 | GDP.pdf v1.1 | MLCR-AA | AA-Omniscience v1.1 accuracy | AA-Omniscience v1.1 non-hallucination rate | LMArena text, Coding category | LMArena text, Multi-Turn category | LMArena text, Instruction Following category | LMArena text, Longer Query category |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | 48.1% | 63.6% | 84.5% | 1736 | 47.8% | 41.1% | 66.23% | 33.66% | 1562 | 1565 | 1543 | 1550 |
| GPT-6.2 Sol | 44.4% | 60.1% | 68.9% | 1607 | 44.8% | 37.2% | 61.63% | 44.57% | 1449 | 1413 | 1423 | 1425 |
| GPT-6.1 Terra | 42.1% | 56.6% | 64% | 1396 | 42.6% | 30.6% | 47.63% | 65.5% | 1476 | 1432 | 1437 | 1441 |
| GPT-6 Luna | 25.2% | 12.6% | 45.9% | 1335 | 39.4% | 26.1% | 39.63% | 20.65% | 1430 | 1393 | 1401 | 1401 |
| Claude Fable 5.2 | 48.8% | 61.6% | 81.3% | 1776 | 43.6% | 43.9% | 79.13% | 40.73% | 1493 | 1465 | 1489 | 1497 |
| Claude Opus 5.5 | 46.9% | 59.1% | 64.7% | 1789 | 39.4% | 27.8% | 65.5% | 49.66% | 1539 | 1508 | 1528 | 1528 |
| Claude Sonnet 5.5 | 41.9% | 65.2% | 69.3% | 1804 | 44% | 41.7% | 51.47% | 56.73% | 1500 | 1457 | 1483 | 1485 |
| Claude Haiku 5.5 | 34.9% | 33.3% | 45.9% | 1567 | 35.8% | 35% | 34.67% | 65.77% | 1453 | 1390 | 1408 | 1396 |
| Gemini 4 Carbon | 40.6% | 66.2% | 77.5% | 1611 | 41.2% | 19.4% | 58.27% | 88.58% | 1548 | 1547 | 1545 | 1557 |
| Gemini 4 Hydrogen | 39% | 55.1% | 85.4% | 1563 | 38% | 21.1% | 50.47% | 91.52% | 1511 | 1496 | 1512 | 1523 |
| Gemini 3.8 Flash | 18.7% | 18.2% | – | 1205 | – | 10.6% | 50.53% | 44.88% | 1510 | 1504 | 1494 | 1509 |
| Gemini 3.5 Flash-Lite | 6% | 1% | 34.1% | 659 | – | 10.6% | 26.5% | 73.29% | 1454 | 1447 | 1420 | 1435 |
| Mistral Large 4 | 15% | 24.7% | 58.8% | 1344 | 32.2% | 17.8% | 26% | 71.8% | 1464 | 1417 | 1418 | 1411 |
| Mistral Small 4 | 0% | 0% | 1% | 250 | 0% | 1.7% | 21.37% | 33.45% | – | – | – | – |
| Ministral 3 (3B) | – | 0% | 0.7% | 0 | 0% | 0% | – | – | – | – | – | – |
| DeepSeek V4 Pro | 17.1% | 14.1% | 52.7% | 1250 | – | – | 45.2% | 5.9% | 1467 | 1453 | 1448 | 1457 |
| DeepSeek V4.1 Flash | 28.4% | 53% | 75.8% | 1634 | 38.8% | 32.2% | 38.77% | 35.82% | – | – | – | – |
| gpt-oss-120b | 0% | 0% | 0.2% | 0 | 4.2% | 1.7% | 21.67% | 13.06% | – | – | 1318 | 1319 |
| gpt-oss-20b | – | 0% | 0.2% | 0 | 2% | 1.1% | – | – | – | – | – | – |

Where each model's results come from:

- GPT-6.3 Astra: tests: [GPT-6.3 Astra (Persistent; MLCR-AA at Max)](https://artificialanalysis.ai/models/gpt-6-3-astra); votes: LMArena row "GPT-6.3 Astra (Max)".
- GPT-6.2 Sol: tests: [GPT-6.2 Sol (Max)](https://artificialanalysis.ai/models/gpt-6-2-sol); votes: LMArena row "GPT-6.2 Sol (Max)".
- GPT-6.1 Terra: tests: [GPT-6.1 Terra (Max)](https://artificialanalysis.ai/models/gpt-6-1-terra); votes: LMArena row "GPT-6.1 Terra (Max)".
- GPT-6 Luna: tests: [GPT-6 Luna (Max)](https://artificialanalysis.ai/models/gpt-6-luna); votes: LMArena row "GPT-6 Luna (Max)".
- Claude Fable 5.2: tests: [Claude Fable 5.2 (Max)](https://artificialanalysis.ai/models/claude-fable-5-2); votes: LMArena row "Claude Fable 5.2 (Max)".
- Claude Opus 5.5: tests: [Claude Opus 5.5 (Max)](https://artificialanalysis.ai/models/claude-opus-5-5); votes: LMArena row "Claude Opus 5.5 (High)".
- Claude Sonnet 5.5: tests: [Claude Sonnet 5.5 (Max)](https://artificialanalysis.ai/models/claude-sonnet-5-5); votes: LMArena row "Claude Sonnet 5.5 (xHigh)".
- Claude Haiku 5.5: tests: [Claude Haiku 5.5 (Max)](https://artificialanalysis.ai/models/claude-haiku-5-5); votes: LMArena row "Claude Haiku 5.5 (High)".
- Gemini 4 Carbon: tests: [Gemini 4 Carbon (High)](https://artificialanalysis.ai/models/gemini-4-carbon); votes: LMArena row "Gemini 4 Carbon (High)".
- Gemini 4 Hydrogen: tests: [Gemini 4 Hydrogen (Xhigh)](https://artificialanalysis.ai/models/gemini-4-hydrogen); votes: LMArena row "Gemini 4 Hydrogen (xHigh)".
- Gemini 3.8 Flash: tests: [Gemini 3.8 Flash (High)](https://artificialanalysis.ai/models/gemini-3-8-flash); votes: LMArena row "Gemini 3.8 Flash (High)"; no result on AutomationBench-AA, GDP.pdf v1.1.
- Gemini 3.5 Flash-Lite: tests: [Gemini 3.5 Flash-Lite](https://artificialanalysis.ai/models/gemini-3-5-flash-lite); votes: LMArena row "Gemini 3.5 Flash-Lite"; no result on GDP.pdf v1.1.
- Mistral Large 4: tests: [Mistral Large 4 (High)](https://artificialanalysis.ai/models/mistral-large-4); votes: LMArena row "Mistral Large 4".
- Mistral Small 4: tests: [Mistral Small 4 (Reasoning)](https://artificialanalysis.ai/models/mistral-small-4); votes: not on the LMArena boards we use; no result on LMArena text, Coding category, LMArena text, Multi-Turn category, LMArena text, Instruction Following category, LMArena text, Longer Query category.
- Ministral 3 (3B): tests: [Ministral 3 3B](https://artificialanalysis.ai/models/ministral-3-3b); votes: not on the LMArena boards we use; no result on FrontierCode-AA 2.0, AA-Omniscience v1.1 accuracy, AA-Omniscience v1.1 non-hallucination rate, LMArena text, Coding category, LMArena text, Multi-Turn category, LMArena text, Instruction Following category, LMArena text, Longer Query category.
- DeepSeek V4 Pro: tests: [DeepSeek V4 Pro 0813 (Max)](https://artificialanalysis.ai/models/deepseek-v4-pro); votes: LMArena row "DeepSeek-V4-Pro (High, 20260813)"; no result on GDP.pdf v1.1, MLCR-AA.
- DeepSeek V4.1 Flash: tests: [DeepSeek V4.1 Flash 1214 (Max)](https://artificialanalysis.ai/models/deepseek-v4-1-flash); votes: not on the LMArena boards we use; no result on LMArena text, Coding category, LMArena text, Multi-Turn category, LMArena text, Instruction Following category, LMArena text, Longer Query category.
- gpt-oss-120b: tests: [gpt-oss-120b (High)](https://artificialanalysis.ai/models/gpt-oss-120b); votes: LMArena row "gpt-oss-120b"; no result on LMArena text, Coding category, LMArena text, Multi-Turn category.
- gpt-oss-20b: tests: [gpt-oss-20b (High)](https://artificialanalysis.ai/models/gpt-oss-20b); votes: not on the LMArena boards we use; no result on FrontierCode-AA 2.0, AA-Omniscience v1.1 accuracy, AA-Omniscience v1.1 non-hallucination rate, LMArena text, Coding category, LMArena text, Multi-Turn category, LMArena text, Instruction Following category, LMArena text, Longer Query category.

## What we looked at and left out

- **One overall index.** The previous version tiered models on the Artificial Analysis Intelligence Index alone, then picked the cheapest in each tier, so most coding workloads got the same model whatever the team used. The index mixes science and general knowledge into a coding decision, so it is no longer used.
- **Usage share** (for example OpenRouter's rankings by task). It shows what developers pay for, which mixes price with quality and leaves out most models in this list, so it would reward popularity rather than fit. It is not in the score.
- **LMArena's overall board.** The category boards (Coding, Multi-Turn, Instruction Following, Longer Query) match our tasks better, so we use those.

## Known limits

- Test results are for each model's best reasoning setting. Those settings write more output tokens, so a cheap model can cost more than its price suggests. The engine uses the output tokens you enter.
- New models have fewer human votes, so their Elo can still move by 10 to 20 points. Differences of a few points between models are within what the sources can tell apart.
- Gemini models refuse to guess far more often than others on AA-Omniscience, which helps them on chat, summaries, RAG and extraction. That is a real strength for answering from documents, but it is one signal among several, so its weight is capped at 20%.
- Agentic work has no vote-based board that covers these models, so its score rests on tests only.
- Before switching a production workload, run your own evals on a sample of real traffic.
