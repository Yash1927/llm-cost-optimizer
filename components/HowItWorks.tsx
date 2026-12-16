// The short explanation under the tool: the four moves, in the order the engine applies them.

import { METERLINE_DISCOUNT, ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import { percent } from "@/lib/format";

const STEPS = [
  {
    title: "Cheaper model",
    body: "Each workload moves to the cheapest model rated good enough for that kind of task, using public benchmark scores. You choose how strict to be.",
  },
  {
    title: "Routing",
    body: `If you allow it, the easy ${percent(ROUTING_EASY_SHARE)} of requests go to a small model. The rest stay on the main one.`,
  },
  {
    title: "Prompt caching",
    body: "The part of every prompt that never changes is billed at the provider's cache price, including the cost of writing it to the cache.",
  },
  {
    title: "Batch or off-peak",
    body: "Requests nobody is waiting on use the batch API at about half price, or DeepSeek's cheaper off-peak hours.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="mt-24 scroll-mt-8">
      <h2 id="how-title" className="text-2xl font-semibold tracking-tight text-ink">
        How it works
      </h2>
      <p className="mt-2 max-w-2xl leading-relaxed text-muted">
        Four moves, always in this order. Each one works on the bill the move before it left, so no saving is counted twice.
      </p>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-2xl border border-line bg-surface p-6">
            <span className="text-sm font-semibold tabular-nums text-save-strong">0{i + 1}</span>
            <h3 className="mt-2 font-semibold text-ink">{step.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted">
        After that, Meterline can take a flat {percent(METERLINE_DISCOUNT)} off what is left through committed capacity. We show it
        separately, because it is a deal you sign, not a change you make.
      </p>
    </section>
  );
}
