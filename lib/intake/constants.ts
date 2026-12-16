// Limits and examples shared by the browser and the server. No server-only imports here.

export const MIN_DESCRIPTION_CHARS = 10;
export const MAX_DESCRIPTION_CHARS = 2_000;

/** Shown as examples next to the text box and used in tests. */
export const EXAMPLE_DESCRIPTIONS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Our coding agent uses Claude Fable 5.2, around 3,000 tasks a day with big prompts, and it must stay top quality.",
  "We summarise about 500 sales calls a week with Gemini 4 Carbon. Summaries can be ready the next morning.",
] as const;
