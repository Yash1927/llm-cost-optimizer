# Customer conversations

On 20 Dec 2026 I asked three people who pay for LLM APIs to try TokenTrim with their own workloads and tell me what they thought. Overall, they found it good for rough estimates and mostly accurate. Output tokens and cache savings went up and down a little from their real numbers.

## 1. TalkMate, founder (my own app)

- **Company stage:** solo founder
- **Approximate monthly LLM spend:** about $100 a month

I run TalkMate myself, so this is my own bill, not an outside customer. I'm including it because it's the one case where I could check TokenTrim's estimate against a real bill.

**In my words:**
> "I ran TalkMate's real usage through it, and the estimate came out within about 20% of what I actually pay."
> "Input costs were close. Output tokens and caching were where it drifted."
> "For a rough check before changing models, that's good enough for me."

**What I found:** I ran TalkMate's usage through TokenTrim, and the estimated cost was off by only about 20%. The rest of the numbers were accurate.

**Most surprising thing:** The estimate was close overall, but the gap came from output tokens and caching, which are hard to guess from a description.

**What it changed in TokenTrim:** It showed me that output length and cache hits are the weakest parts of the estimate, so those are the first things to make easier to adjust.

## 2. Yashas, founder, Bot Point

- **Company stage:** early-stage
- **Approximate monthly LLM spend:** in the hundreds to low thousands of dollars a month (their estimate)

**In their words:**
> "Honestly the estimate is useful, but I'd pay for it if it just watched our usage and turned on caching by itself."

**What they said:** The rough estimates are already useful and mostly accurate. It would be great if TokenTrim could connect to their usage and monitor it automatically, then take actions to save cost on its own, like adding caching, and keep improving over time.

**Most surprising thing they said:** They wanted the tool to act, not just estimate: watch real usage and cut cost by itself.

**What it changed in TokenTrim:** Automatic monitoring and cost-saving actions are now the top item on the roadmap. Today TokenTrim gives a one-time estimate; this showed that teams want it to keep watching.

## 3. Software developer, stealth startup

- **Company stage:** stealth, mid-sized startup
- **Approximate monthly LLM spend:** in the low thousands of dollars a month (their estimate)

**In their words:**
> "Honestly it was pretty accurate for what we run. Output tokens and caching were a bit off, but nothing that would change our decision."

**What they said:** The estimate was accurate for their workload, with just a little up and down.

**Most surprising thing they said:** Even without exact token counts, the estimate landed close to what they actually pay.

**What it changed in TokenTrim:** It confirmed the cost engine is trustworthy as a rough estimate, and pointed to the same small drift in output tokens and cache that TalkMate showed.
