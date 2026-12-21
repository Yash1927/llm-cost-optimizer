# Retro

## 1. The hardest bug, and how I found it

While testing the results page, the numbers changed on their own. Prompt caching dropped from −$481 to −$3.30 a month and the new bill jumped from $1,634 to $2,111, between two screenshots, with nobody touching the form.

**What I suspected first:** the scroll wheel. The page scrolled past the range sliders, and some browsers change a slider's value when you scroll over it. If that were it, every visitor scrolling the form would silently change their own inputs, which would be a nasty bug in a tool whose whole point is trustworthy numbers.

**What I tried:** I read the saved workload from `localStorage`. The coding assistant's "same start on every prompt" had gone from 60% to 25%, which explained the caching drop exactly: 25% of a 3,000-token prompt is 750 tokens, below OpenAI's 1,024-token cache minimum. Then I scrolled over the slider on purpose, with the mouse right on it. The value did not move. So it wasn't the wheel.

**What it was:** the same app was open in a second tab, and someone was editing the form there. The form state lives in `localStorage` behind a `useSyncExternalStore` hook that listens for the browser's `storage` event, so a change in one tab updates every other tab. A screenshot taken mid-transition also made the chart look wrong for a moment: the bars ease to new widths over half a second, so one capture showed new numbers next to old bars. Reading the text and the bar widths in the same instant showed they always matched.

**What I kept:** the cross-tab sync is the correct behaviour, because two tabs with different saved forms would overwrite each other on reload. The lesson I took: when numbers "change by themselves", check what else can write to the state before blaming the UI, and read the value and its rendering at the same moment rather than from two screenshots.

## 2. A decision I reversed, and what changed my mind

On day 2 I set the quality cut-offs for "everyday" tasks (chat, summaries, Q&A, classification) so that any model scoring 35+ on the Artificial Analysis Intelligence Index counted as **Strong**, and Strong is what "good enough is fine" allows. The reasoning was that these tasks are forgiving, so smaller models should qualify sooner. It was a written rule, applied the same way to every model, and it felt defensible.

Then I used the tool like a customer would. Almost every "good enough" workload came back with the same answer: **move to Claude Haiku 5.5**. Haiku scores 37, just over the line, and costs $0.10 / $0.50 per million tokens, about a fortieth of the frontier models. The engine was doing exactly what the rule said. The rule was the problem: a model at about half the top score (65) is not "strong" for a team that cares about quality, and a recommendation that always says "use the smallest model" is one nobody would trust.

My first fix was to raise the Strong bar for everyday tasks from 35 to 45. Haiku stopped winning, and I added a test that failed if a "good enough" line ever got a Basic model.

But on day 4 I saw the same problem again in a different shape. Every coding workload on "good enough" now got GPT-6.1 Terra, and every "must stay frontier" workload got GPT-6.2 Sol, whatever model the team started from. Raising the bar hadn't fixed the real issue: one overall score decided the tier, and price decided everything inside it, so one model won almost every task. So I reversed the approach itself. Every model now gets its own 0-100 score for each task type, built from task-specific tests on Artificial Analysis and blind user votes on LMArena. "Good enough" now means at most 10 points below the model you already use, and never below Strong. A switch to another provider has to save at least another 10% of today's bill, and within 15% of the cheapest price the higher-scoring model wins. Before the change, six big starting models got the identical pick in 18 of 18 task and quality combinations. After it, they matched in 1. A follow-up fix made sure the tool never recommends a plan that costs more than staying where you are.

What changed my mind both times was not a new benchmark. It was seeing the output as a user would. A rule can be consistent and still be wrong, and the cheapest answer is only useful if people believe it.

## 3. How the intake prompt evolved

The first live test of the intake (v1, with `gpt-4o-mini`) broke on one of our own example descriptions: *"Our coding agent uses Claude Fable 5.2, around 3,000 tasks a day with big prompts, and it must stay top quality."* The visitor got the fallback message, "The AI's answer did not pass our checks", even though the description is about as clear as they come.

**What I suspected:** a bad model id or a wrong conversion of "3,000 tasks a day", because those were the hard parts of the prompt. The two other test inputs had worked: a support bot plus nightly tagging came back as two correct cards, and a deliberately vague "we use gpt a lot" came back with every value marked as an estimate.

**What I tried:** I added one log line on the server that prints which schema rule failed, with field paths only and never the visitor's text. It said `lines.0.inferred.0: Invalid option`. The model id, task, numbers and quality were all fine. The model had put a name in its "fields I estimated" list that isn't one of our eight field names, and the schema rejected the entire answer for that one word.

**What fixed it (intake v2):**
- **The prompt** now lists the only names allowed in that list.
- **The schema** drops unknown names from it instead of failing, because that list only decides which values get an "AI estimate" badge.
- **Everything that feeds the maths** (model, task, counts, shares) is still checked strictly.

The same description now fills one card correctly: Claude Fable 5.2, code, 90,000 requests a month, must stay frontier, with the guessed token sizes marked for review. A test now replays this case.

**What I took from it:** being strict everywhere is not the same as being safe. A field that only drives a label should not be able to sink an answer; a field that drives the numbers should. The same test run also showed the rate limit working: my sixth call within ten minutes was refused with the friendly message, exactly as designed.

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

- **Discipline: 10.** I shipped every required feature and file, logged each day in BUILD_LOG.md, and ran CI on every push.
- **Code quality: 9.** The code is clean and has 64 tests. But one bug still slipped through: sometimes the tool suggested a model that cost more than the one you already use. I only caught it while testing the live site, and then I wrote a test for it.
- **Design sense: 9.** I rebuilt the form around four plain questions after watching a first-time user get lost, though the results page is still dense on a phone.
- **Problem-solving: 8.** I traced each bug to its real cause, like the cross-tab state and the intake's estimated-fields list, but some took longer than they should have.
- **Product thinking: 9.5.** I changed the model picks twice when the output looked wrong to a user, and the feedback I gathered points to monitoring as the next step.
