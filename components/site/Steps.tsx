// "How it works" in three steps, right before the form, so a first-time visitor knows what they
// are about to do and what they get back. Each step carries a tiny drawing of its own output.

import { container } from "@/components/ui/styles";
import { MODELS, PROVIDER_NAMES } from "@/lib/catalog/models";
import { percent, usd } from "@/lib/format";
import { EXAMPLE_RESULT, EXAMPLE_SHARE } from "./example";
import { SectionHeading } from "./SectionHeading";

function DescribeSketch() {
  return (
    <div aria-hidden className="space-y-2">
      {["Model", "What it does", "Requests a month"].map((field, i) => (
        <div key={field} className="flex items-center justify-between rounded-lg border border-line bg-card px-3 py-2">
          <span className="text-[12px] text-faint">{field}</span>
          <span className={`h-2 rounded-full bg-night/80 ${["w-16", "w-12", "w-10"][i]}`} />
        </div>
      ))}
    </div>
  );
}

function PriceSketch() {
  const widths = ["92%", "70%", "54%", "38%", "22%"];
  return (
    <div aria-hidden className="space-y-2 rounded-lg border border-line bg-card p-3">
      {widths.map((width, i) => (
        <div key={width} className="flex items-center gap-2">
          <span className="w-6 font-mono text-[10px] text-faint">{String.fromCharCode(65 + i)}</span>
          <span className={`h-2 rounded-full ${i === 4 ? "bg-lime-bar" : "bg-line-strong"}`} style={{ width }} />
        </div>
      ))}
    </div>
  );
}

function PlanSketch() {
  return (
    <div aria-hidden className="rounded-lg bg-night p-3 font-mono text-[11px]">
      <div className="flex justify-between text-ash">
        <span>Now, a month</span>
        <span className="line-through decoration-ash-dim">{usd(EXAMPLE_RESULT.totals.current)}</span>
      </div>
      <div className="mt-1.5 flex justify-between text-snow">
        <span>After, a month</span>
        <span>{usd(EXAMPLE_RESULT.totals.afterWait)}</span>
      </div>
      <div className="mt-2.5 rounded bg-lime px-2 py-1 text-center font-medium text-night">You save {percent(EXAMPLE_SHARE)}</div>
    </div>
  );
}

const STEPS = [
  {
    title: "Describe what you run",
    text: "Pick the model, what it does and roughly how many requests. About a minute per workload.",
    sketch: <DescribeSketch />,
  },
  {
    title: "We price every option",
    text: `${MODELS.length} models from ${Object.keys(PROVIDER_NAMES).length} providers at official list prices, each scored per task on public tests and blind user votes.`,
    sketch: <PriceSketch />,
  },
  {
    title: "Get your savings plan",
    text: "What to switch, cache and batch, what you save, and the reason for every change.",
    sketch: <PlanSketch />,
  },
];

export function Steps() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-6 bg-mist py-20 sm:py-24">
      <div className={container}>
        <SectionHeading id="how-title" kicker="How it works" title="Your bill, re-checked in three steps." />
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col rounded-3xl border border-line bg-card/70 p-6">
              <span className="grid size-9 place-items-center rounded-full bg-night font-mono text-[13px] font-medium text-lime">{i + 1}</span>
              <h3 className="mt-5 font-display text-[24px] leading-tight font-bold tracking-[-0.02em] font-stretch-semi-condensed">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{step.text}</p>
              <div className="mt-6 flex-1 content-end">{step.sketch}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
