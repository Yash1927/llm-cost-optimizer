# Retro

> **TODO (Yash) before submitting:** rewrite answers 1, 2 and 4 in your own words. Answer 3 needs a real input that broke the intake once the AI key is set (see the note there). Answer 5 is yours alone. Delete this note.

## 1. The hardest bug, and how I found it

While testing the results page, the numbers changed on their own. Prompt caching dropped from −$481 to −$3.30 a month and the new bill jumped from $1,634 to $2,111, between two screenshots, with nobody touching the form.

**What I suspected first:** the scroll wheel. The page scrolled past the range sliders, and some browsers change a slider's value when you scroll over it. If that were it, every visitor scrolling the form would silently change their own inputs, which would be a nasty bug in a tool whose whole point is trustworthy numbers.

**What I tried:** I read the saved workload from `localStorage`. The coding assistant's "same start on every prompt" had gone from 60% to 25%, which explained the caching drop exactly: 25% of a 3,000-token prompt is 750 tokens, below OpenAI's 1,024-token cache minimum. Then I scrolled over the slider on purpose, with the mouse right on it. The value did not move. So it wasn't the wheel.

**What it was:** the same app was open in a second tab, and someone was editing the form there. The form state lives in `localStorage` behind a `useSyncExternalStore` hook that listens for the browser's `storage` event, so a change in one tab updates every other tab. A screenshot taken mid-transition also made the chart look wrong for a moment: the bars ease to new widths over half a second, so one capture showed new numbers next to old bars. Reading the text and the bar widths in the same instant showed they always matched.

**What I kept:** the cross-tab sync is the correct behaviour, because two tabs with different saved forms would overwrite each other on reload. The lesson I took: when numbers "change by themselves", check what else can write to the state before blaming the UI, and read the value and its rendering at the same moment rather than from two screenshots.

## 2. A decision I reversed, and what changed my mind

On day 2 I set the quality cut-offs for "everyday" tasks (chat, summaries, Q&A, classification) so that any model scoring 35+ on the Artificial Analysis Intelligence Index counted as **Strong**, and Strong is what "good enough is fine" allows. The reasoning was that these tasks are forgiving, so smaller models should qualify sooner. It was a written rule, applied the same way to every model, and it felt defensible.

Then I used the tool like a customer would. Almost every "good enough" workload came back with the same answer: **move to Claude Haiku 5.5**. Haiku scores 37, just over the line, and costs $0.10 / $0.50 per million tokens, about a fortieth of the frontier models. The engine was doing exactly what the rule said. The rule was the problem: a model at about half the top score (65) is not "strong" for a team that cares about quality, and a recommendation that always says "use the smallest model" is one nobody would trust.

I changed the Strong bar for everyday tasks from 35 to **45**, about 70% of the best score. Haiku is now Basic everywhere, so it is only suggested when someone picks "cheapest that works", or as the small model that takes the easy 30% of requests when routing is on. "Good enough" now picks across GPT-6.1 Terra, Gemini 3.8 Flash and Gemini 4 Hydrogen, depending on the task and the date. I also added two guards: a test that fails if a "good enough" line ever gets a Basic model, and a note in the comparison table whenever an option is rated below what the team uses today ("test it on real traffic first").

What changed my mind was not a new benchmark. It was seeing the output as a user would. A rule can be consistent and still be wrong, and the cheapest answer is only useful if people believe it.

## 3. How the intake prompt evolved

> **TODO (Yash):** set an AI key (see README), then try the three example descriptions plus a few of your own, including messy ones: a very vague one ("we use GPT a lot"), one with per-day numbers, one naming a model we don't price, and one that tries to override the instructions. Note the first input that produced a wrong or rejected answer, what the model returned, and the change to `lib/intake/prompt.ts` or the schema that fixed it. Write it up here (150–400 words) and add a "What we tried that did not work" note to PROMPTS.md through `scripts/render-docs.ts`.

## 4. How I used AI coding tools

**Which tools:** Claude Code (Anthropic's coding agent) inside VS Code, for most of the week. I also used Claude in Chrome to read pricing pages and benchmark leaderboards, and to look at reference sites for the design.

**What I used them for:** researching every provider's prices, cache rules and batch discounts; writing the cost engine, the tests, the Next.js app, the intake, the database layer and these docs; and running checks (lint, type-check, tests, Lighthouse) and fixing what failed. Most of the code was written by the agent, with me directing what to build, reviewing the result in the browser, and pushing back when something was wrong.

**What I didn't trust them with:**
- **Prices and benchmark scores.** Every number had to come from an official page with its URL and check date. Gaps stayed as written assumptions, never filled with a plausible number.
- **The arithmetic in the product.** That's why the LLM only fills in the form.
- **The customer conversations.** Those are mine and real.
- **Pushing to GitHub.** I reviewed the diff and pushed myself.

**When it was wrong and I caught it:**

1. **Claude Haiku won almost everything.** The first tier rules made Claude Haiku 5.5 the recommendation for almost every "good enough" workload. All the tests passed, because the code did what the rule said. I caught it by using the tool and asking why everything pointed to the same small model, and that led to the cut-off change in answer 2.
2. **The first form overwhelmed newcomers.** The agent's first form put token counts, prefix share and routing on one screen. Trying it as a first-time user, I couldn't tell what to fill in or who Meterline was, so we rebuilt it around four plain questions with the technical settings folded away.
3. **The Meterline copy said things the brief didn't.** It claimed Meterline "can help you make these changes safely". I asked what Meterline is, we checked the brief's exact wording, and the copy was corrected.

## 5. Self-rating (1 to 10)

> **TODO (Yash):** your own ratings and one sentence of reasoning each.

- **Discipline:**
- **Code quality:**
- **Design sense:**
- **Problem-solving:**
- **Product thinking:**
