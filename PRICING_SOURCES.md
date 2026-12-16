# Pricing sources

Every price the cost engine uses, with the official page it came from and the day it was checked.
Prices are US dollars per 1 million tokens, standard tier, for prompts up to 100,000 tokens.

This file is generated from `lib/catalog/models.ts` by `npm run gen:docs`. Please do not edit it by hand: a test fails when the two disagree.

## OpenAI
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching for GPT-6.3 Astra: write $10 / read $0.40 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching for GPT-6.2 Sol: write $2.50 / read $0.10 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching for GPT-6.1 Terra: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching for GPT-6 Luna: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Batch API: 50% off input and output for requests that can wait up to 24 hours; cache discounts also apply — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-16

Notes:
- Cache rules are those the caching guide gives for "GPT-5.6 and later": 1,024-token minimum, writes at 1.25x input for the default 30-minute lifetime.
- The Batch table lists cached-input prices for these models, so cache discounts also apply to batch requests.

## Anthropic
- Claude Fable 5.2 (`claude-fable-5-2`): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching for Claude Fable 5.2: write $10 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-16
- Claude Opus 5.5 (`claude-opus-5-5`): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching for Claude Opus 5.5: write $5 / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-16
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching for Claude Sonnet 5.5: write $2.50 / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-16
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching for Claude Haiku 5.5: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-16
- Batch API: 50% off input and output for requests that can wait up to 24 hours; cache discounts also apply — https://platform.claude.com/docs/en/build-with-claude/batch-processing — checked 2026-12-16

Notes:
- Cache write is the 5-minute price (1.25x input). The pricing FAQ says: "Batch API and prompt caching discounts can be combined."
- Claude Haiku 5.5: These are the prices for prompts up to 100,000 tokens. Longer prompts cost more.

## Google
- Gemini 4 Carbon (`gemini-4-carbon`): input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Prompt caching for Gemini 4 Carbon: write $4 / read $0.20 per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-16
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Prompt caching for Gemini 4 Hydrogen: write $1.50 / read $0.075 per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-16
- Gemini 3.8 Flash (`gemini-3.8-flash`): input $0.75 / output $3.75 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Prompt caching for Gemini 3.8 Flash: write $0.75 / read $0.075 per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-16
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Prompt caching for Gemini 3.5 Flash-Lite: write $0.30 / read $0.03 per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-16
- Batch API: 50% off input and output for requests that can wait up to 24 hours; we apply only the larger of the batch and cache discounts — https://aistudio.google.com/docs/batch-api — checked 2026-12-16
- Announced change, Gemini 4 Carbon from 2027-01-12: cache write $5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Announced change, Gemini 4 Hydrogen from 2027-01-12: cache write $1.875 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Announced change, Gemini 3.8 Flash from 2027-01-01: input $1.50 / output $7.50; cache write $1.50 / read $0.15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16

Notes:
- Implicit caching is automatic with no write surcharge today. Google gives a best-effort lifetime of up to 24 hours; we assume 60 minutes to stay conservative.
- Google does not say whether batch and cache discounts combine, so we apply only the larger one.
- Gemini 4 Carbon, Gemini 4 Hydrogen: Gemini 4 cache writes start costing 1.25x input on 12 January 2027.
- Gemini 3.8 Flash: Google lists these prices "through December 31, 2026". From 1 January 2027 they double.
- Gemini 3.5 Flash-Lite: Flash-Lite is not in the caching table. We use the 4,096-token minimum the page gives for "Gemini 4 and Gemini 3 models".

## Mistral
- Mistral Large 4 (`mistral-large-latest`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Prompt caching for Mistral Large 4: write $0.70 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
- Mistral Small 4 (`mistral-small-latest`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Prompt caching for Mistral Small 4: write $0.15 / read $0.015 per 1M tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
- Ministral 3 (3B) (`ministral-3b-latest`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Prompt caching for Ministral 3 (3B): write $0.10 / read $0.01 per 1M tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
- Batch API: 50% off input and output for requests that can wait up to 24 hours; we apply only the larger of the batch and cache discounts — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-16

Notes:
- Cached tokens cost 10% of input (caching page). Cache blocks are 64 tokens. No cache lifetime is stated, so we assume 5 minutes.
- Mistral does not say whether batch and cache discounts combine, so we apply only the larger one.
- Mistral Large 4: The pricing page FAQ quotes $0.5 / $1.5 for "Mistral Large"; we use the pricing table's $0.7 / $2.1 for Mistral Large 4.

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Prompt caching for DeepSeek V4 Pro: write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-16
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Prompt caching for DeepSeek V4.1 Flash: write $0.30 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-16
- Off-peak hours: 50% off input and output outside the 35 peak hours a week; cache discounts also apply — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16

Notes:
- Peak hours are 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday (35 of 168 hours). Off-peak rates are half of peak.
- Prices shown are peak. Today's cost assumes traffic is spread evenly over the week; requests that can wait are moved off-peak.
- DeepSeek has no batch API. Caching is automatic with no minimum size stated; we assume a 60-minute lifetime.

## Groq
- gpt-oss-120b (`openai/gpt-oss-120b`): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- Prompt caching for gpt-oss-120b: write $0.33 / read $0.165 per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
- gpt-oss-20b (`openai/gpt-oss-20b`): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- Prompt caching for gpt-oss-20b: write $0.17 / read $0.085 per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
- Batch API: 50% off input and output for requests that can wait up to 24 hours; we apply only the larger of the batch and cache discounts — https://console.groq.com/docs/batch — checked 2026-12-16

Notes:
- Cached input tokens get a 50% discount and expire after 2 hours without use. No minimum length is stated verbatim, so we assume 1,024 tokens.
- Groq's batch page says the batch discount "does not stack with prompt caching discounts".
- Llama 3.3 70B and Llama 3.1 8B are listed as "Contact Sales" with no public price, so they are not in this list.
