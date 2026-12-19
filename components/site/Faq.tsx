// Short answers to what a first-time visitor actually wonders, including who Meterline is.

import { container, linkLight } from "@/components/ui/styles";
import { CATALOG_VERSION, MODELS } from "@/lib/catalog/models";
import { METERLINE_DISCOUNT, ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import { percent } from "@/lib/format";
import { SITE } from "@/lib/site";
import type { ReactNode } from "react";
import { SectionHeading } from "./SectionHeading";

const checkedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
  new Date(CATALOG_VERSION),
);

const QUESTIONS: { q: string; a: ReactNode }[] = [
  {
    q: "What does this tool do?",
    a: `It prices what you run today against ${MODELS.length} models, then finds the cheapest setup that still meets your quality bar: which model to switch to, what to cache, what to batch, and how much that saves.`,
  },
  {
    q: "What do I need to fill in?",
    a: "Just the model you use, what it does and roughly how many requests a month. Everything else has sensible defaults you can change under Fine-tune.",
  },
  {
    q: "Is my data stored?",
    a: "Not unless you choose to. The maths runs in your browser and your cards are saved only on your device. If you use the AI helper, your description goes to our AI provider to fill in the cards. If you share or email a report, we store the workload (models, volumes, settings) so the link works, and your email separately. A shared link never shows your email or company.",
  },
  {
    q: "How accurate is this?",
    a: (
      <>
        Prices are copied from each provider&apos;s official pricing page, checked {checkedOn}, and the maths is fixed code, so the same inputs always give the same
        answer. Quality scores come from task-specific public tests and blind user votes, so test a switch on a sample of your own traffic first.{" "}
        <a href={SITE.pricingSourcesUrl} className={linkLight}>
          See every price source
        </a>
        .
      </>
    ),
  },
  {
    q: "How is the saving worked out?",
    a: `Four moves, always in this order: a cheaper model that still meets your bar, sending the easy ${percent(ROUTING_EASY_SHARE)} of requests to a small model (if you allow it), prompt caching, and batch or off-peak pricing for requests that can wait. Each move works on what the one before it left, so nothing is counted twice.`,
  },
  {
    q: "What is Meterline?",
    a: `Meterline is the team behind this free tool. It sells committed-use LLM capacity at a discount and runs a routing gateway that sends each request to the cheapest model that can handle it. We show its discount separately, as a flat ${percent(METERLINE_DISCOUNT)} estimate, because it is a deal you sign, not a change you make.`,
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-6 border-t border-line bg-mist py-20 sm:py-24">
      <div className={`${container} grid gap-12 lg:grid-cols-[1fr_1.5fr]`}>
        <SectionHeading id="faq-title" kicker="FAQ" title="Good questions." text="Anything else, the full method and every source are on GitHub." />
        <div className="divide-y divide-line border-y border-line">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 [&::-webkit-details-marker]:hidden">
                <span className="text-[17px] font-semibold text-ink">{q}</span>
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong text-[18px] leading-none text-ink transition group-open:rotate-45 group-open:border-night group-open:bg-night group-open:text-lime">
                  +
                </span>
              </summary>
              <div className="pr-12 pb-5 text-[15px] leading-relaxed text-muted">{a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
