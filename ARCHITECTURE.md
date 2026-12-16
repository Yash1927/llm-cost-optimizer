# Architecture

**TokenTrim** (working name) tells you what your LLM bill should be.
You describe how you use LLMs, and in a few seconds you see what you pay today, what you could pay, and exactly how.

---

## The big idea

```
  You describe your workload      AI turns it into a form      You check the form      Plain code does the math
  "40k support chats a month"  →  model, requests, tokens   →  fix anything wrong   →  savings, with sources
                                   (the only AI step)                                   (no AI here)
```

Three rules:

1. **AI only fills the form.** Guessing token counts from a sentence is hard for people and easy for an LLM. Arithmetic is easy for code and risky for an LLM. So every number in the report comes from tested code.
2. **Every number has a source.** Prices link to official pricing pages. "This model is good enough" links to a public benchmark or the provider's own docs.
3. **It still works when the AI doesn't.** If the AI is slow, down or over budget, you get the manual form and a short message. Nothing else breaks.

---

## What a visit looks like

```
 ┌───────────┐    ┌────────────────┐    ┌──────────────┐    ┌────────────────┐    ┌──────────────────┐
 │  Landing  │ →  │ Describe it    │ →  │ Check lines  │ →  │ See savings    │ →  │ Save or share    │
 │ (5 sec to │    │ (or fill the   │    │ (guesses are │    │ (big numbers   │    │ (email only now, │
 │ get it)   │    │  form by hand) │    │  marked)     │    │  first)        │    │  after value)    │
 └───────────┘    └────────────────┘    └──────────────┘    └────────────────┘    └──────────────────┘
```

No login anywhere. We ask for an email only after you have seen your savings.

---

## The system in one picture

```mermaid
flowchart LR
  B[Browser<br/>form saved on reload] -- "description" --> I[Intake API]
  I -- "checks: length, rate limit, daily budget" --> L[(LLM)]
  L -- "JSON" --> V{Valid?}
  V -- yes --> B
  V -- "no / timeout / budget hit" --> B
  B -- "workload lines" --> R[Report API]
  R --> E[Cost engine<br/>plain TypeScript]
  P[Price list + model tiers<br/>with sources] --> E
  R --> D[(Postgres)]
  D --> S[Public report page<br/>+ preview image]
  B -- "email" --> M[Lead API] --> D
  M --> X[Email with report link]
```

---

## From a sentence to a shareable report

1. You type a description (up to 2,000 characters).
2. The server checks three things before calling the AI: is the text too long, has this IP asked too often, have we hit today's AI budget? If any answer is yes, you go straight to the manual form.
3. The AI gets a fixed prompt and must answer in a fixed JSON shape, within 8 seconds.
4. The answer is checked against a schema. Bad or missing values never reach the form.
5. You see the lines with every guessed value marked "estimated". You fix what is wrong.
6. You press "Show my savings". The cost engine runs in your browser for an instant result and again on the server, so nobody can save fake numbers.
7. The report is saved with a random link like `/r/k3p9x2`. That page is public, shows models, volumes and savings, and never shows your email or company.

---

## How the savings are calculated

The engine applies five money-saving moves, one after another. Each move works on what is left after the move before it, so nothing is counted twice.

```
  Today's bill                                  $10,000
    − 1. Use a cheaper model that is good enough   −4,000    ← biggest move, so it goes first
    − 2. Send easy requests to a small model         −900    ← only on the traffic that is left
    − 3. Cache the repeated part of the prompt       −700    ← on the model you will actually use
    − 4. Run jobs that can wait in batch             −400    ← on what is left after caching
    = Your bill after changes                       $4,000
    − 5. Meterline's 20% committed discount          −800    ← last, on the final bill
    = With Meterline                                $3,200
```
*(Example numbers, just to show the shape.)*

Why this order: switching models changes the price of every token, so it has to come first. Caching savings on a model you are about to stop using are not real savings, so caching is always worked out on the new model. Because each step only sees what the previous step left, the five savings always add up exactly to the total. A test checks this.

### Each move in one or two lines

- **Cheaper model.** Every model gets a quality level per task type: top, strong, or basic (see `MODEL_TIERS.md`). "Must stay frontier" allows only top, "good enough" allows top or strong, "cheapest that works" allows any. We pick the cheapest model allowed. A per-line switch can keep you on your current provider.
- **Routing.** We assume **30% of requests are easy** (greetings, short follow-ups) and can go to a small model. The RouteLLM study (https://arxiv.org/abs/2406.18665) sent about half of queries to a weaker model and kept about 95% of GPT-4 quality. We use 30% to stay on the safe side.
- **Caching.** Only the repeated part of the prompt is cached, and only if it is longer than the provider's minimum. Each provider has its own price for writing and reading the cache, and we use each one's real numbers.
- **Batch.** The share of requests that can wait up to 24 hours gets the provider's batch price. DeepSeek has no batch API but charges half price off-peak, so for DeepSeek "can wait" means "run it off-peak". If a provider does not say that batch and caching discounts stack, we give only the bigger one.
- **Meterline's 20%.** A flat 20% off the final bill, as the brief says. It is shown separately because you only get it through Meterline.

### What the engine will never do

- Recommend a model that is not suitable for the task.
- Show a negative saving or make one up. If you are already efficient, the report says so.
- Hide that it used a default. Defaults are labelled "estimated".

---

## Keeping the AI cheap, fast and safe

| Guard | Limit | What the user sees if it trips |
|---|---|---|
| Text length | 2,000 characters | A character counter; can't submit more |
| Per-IP limit | 5 tries per 10 minutes, 20 per day | "Try the form below, it takes a minute" |
| Daily AI budget | $2 a day, counted from real token usage | AI helper off until tomorrow, form still works |
| Answer size | about 800 tokens max | Nothing; it just keeps each call's cost known |
| Time limit | 8 seconds | Falls back to the form |
| Budget on the key itself | Set in the provider dashboard | A second wall in case our counter fails |

The brief allows up to $5 a day. We stop at $2 to leave room for error. One call costs a fraction of a cent, so $2 covers hundreds of descriptions a day. IP addresses are stored only as hashes.

The email form has the same IP limit plus a hidden spam trap, so it can't be used to send spam.

---

## What we store

```
 reports  →  the workload, the result, which price list was used, savings   (public)
 leads    →  email, optional company, role and spend band, link to a report (private)
 counters →  rate limits and today's AI spend                               (internal)
```

Public pages only ever read `reports`. Emails live in `leads`, so they can't leak into a shared link.

---

## Design

- **One job per screen.** Describe, check, see savings. Nothing else competes for attention.
- **Big numbers first.** Today's spend, new spend and yearly savings are the largest text on the page, and they count up when the page opens. Watching a number grow feels good and keeps people reading.
- **Clear charts, not decoration.** A simple bar chart shows how much each move saves, and each line has a before → after view. No icon packs, no emoji, no stock art.
- **Short reasons.** One sentence per recommendation, with details one click away.
- **Calm motion.** Numbers count up and bars grow, and that's all. "Reduce motion" turns it off.
- **Accessible.** Real labels, visible focus, good contrast, works with a keyboard, and the chart has a table version for screen readers.
- **Fast.** Server-rendered pages, little JavaScript, no chart library. Target Lighthouse mobile 90+.

---

## Why this stack

| Tool | Why we picked it |
|---|---|
| Next.js + TypeScript | One project for the pages, the API (so the AI key stays on the server) and share pages with previews. Types keep the money math honest. |
| Tailwind CSS | A clean custom design without a template. |
| Zod | Checks the AI's answer at runtime and gives TypeScript types for free. |
| Neon Postgres | Real Postgres with a free tier. It also holds rate-limit counters, so there is only one backend to run. |
| Resend | Simple API for the "here is your report" email. |
| `next/og` | Makes a preview image with the savings number for every shared link. |
| Vitest | Fast tests for the engine and the AI-answer checks. |
| Vercel | Push to deploy, with a preview link for every change. |

---

## The hardest part

Making the savings numbers believable. Prices change, every provider handles caching differently, and "good enough" is a judgement call. We handle it with one price list that carries its sources, quality levels backed by public benchmarks (with judgement calls written down), and tests that lock the math in place.

---

## At 10,000 reports a day

That is about 7 a minute, which the app handles today. What we would change:

- **Rate limits move to Redis**, so checks stay fast in bursts.
- **Preview images are cached**, since a report never changes.
- **Repeated descriptions reuse the AI answer**, because many people paste similar text.
- **Prices update on a schedule**, and saved reports are re-run when a price changes. That also powers "tell me when prices drop".
- **Leads go to Meterline's CRM** through a queue.
