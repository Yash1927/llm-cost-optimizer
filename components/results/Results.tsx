"use client";

// The results page: the headline numbers first, then an honest verdict, then where the savings
// come from, then every workload line by line.

import { CATALOG_VERSION } from "@/lib/catalog/models";
import { METERLINE_DISCOUNT, ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import type { WorkloadResult } from "@/lib/engine/types";
import { percent, usd } from "@/lib/format";
import { SITE } from "@/lib/site";
import { CountUp } from "./CountUp";
import { LineBreakdown } from "./LineBreakdown";
import { SavingsWaterfall } from "./SavingsWaterfall";

const checkedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
  new Date(CATALOG_VERSION),
);

const link = "underline decoration-line-strong underline-offset-2 hover:text-ink";

function Verdict({ result }: { result: WorkloadResult }) {
  const share = result.totals.current > 0 ? result.monthlySaving / result.totals.current : 0;

  if (result.verdict === "low") {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <h3 className="text-lg font-semibold text-ink">Your setup is already lean</h3>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted">
          {result.monthlySaving < 50
            ? `We found ${usd(result.monthlySaving)} a month to save. That is probably not worth changing anything for.`
            : `You would save ${percent(share)} of your bill. Your models already fit your quality bar, so a migration may not pay for itself.`}{" "}
          Prices keep falling, so it is worth checking again in a few months.
        </p>
      </div>
    );
  }

  const prominent = result.verdict === "high";
  return (
    <div className={`rounded-2xl p-6 ${prominent ? "bg-save-soft ring-1 ring-save/25" : "border border-line bg-surface"}`}>
      <h3 className={`font-semibold text-ink ${prominent ? "text-xl" : "text-base"}`}>
        {prominent ? "Your bill is big enough for committed pricing" : "One more option: committed pricing"}
      </h3>
      <p className="mt-2 max-w-2xl leading-relaxed text-muted">
        Meterline buys LLM capacity in bulk. On top of the changes above, that takes a flat {percent(METERLINE_DISCOUNT)} off what is
        left: another <strong className="font-semibold text-ink">{usd(result.meterlineSaving)} a month</strong>
        {prominent && <>, or {usd(result.meterlineSaving * 12)} a year</>}. The {percent(METERLINE_DISCOUNT)} is an estimate, not a quote.
      </p>
    </div>
  );
}

export function Results({ result }: { result: WorkloadResult }) {
  const { totals } = result;
  const share = totals.current > 0 ? result.monthlySaving / totals.current : 0;

  return (
    <section aria-labelledby="results-title" className="animate-rise space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="results-title" className="text-2xl font-semibold tracking-tight text-ink">
          Your savings plan
        </h2>
        <p className="text-sm text-faint">
          Prices checked {checkedOn} ·{" "}
          <a href={SITE.pricingSourcesUrl} className={link}>
            sources
          </a>
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl bg-ink p-7 text-white sm:p-8">
          <p className="text-sm text-stone-300">You could save</p>
          <p className="mt-2 text-5xl font-semibold tracking-tight sm:text-6xl">
            <CountUp value={result.annualSaving} format={usd} />
          </p>
          <p className="mt-2 text-stone-300">
            a year, {percent(share)} of what you pay today
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-faint">Your bill today</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              <CountUp value={totals.current} format={usd} />
            </p>
            <p className="text-sm text-muted">a month</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-faint">After these changes</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              <CountUp value={totals.afterWait} format={usd} />
            </p>
            <p className="text-sm text-muted">a month</p>
          </div>
        </div>
      </div>

      <Verdict result={result} />

      <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7">
        <h3 className="text-lg font-semibold text-ink">Where the savings come from</h3>
        <p className="mt-1 mb-5 text-sm leading-relaxed text-muted">
          Applied in this order, each on what the step before it left, so nothing is counted twice.
        </p>
        <SavingsWaterfall totals={totals} />
      </div>

      <div className="space-y-4">
        <h3 className="pt-2 text-lg font-semibold text-ink">Workload by workload</h3>
        {result.lines.map((line, i) => (
          <LineBreakdown key={line.line.id} result={line} index={i} />
        ))}
      </div>

      <div className="rounded-2xl border border-dashed border-line-strong p-5 text-sm leading-relaxed text-muted sm:p-6">
        <h3 className="font-semibold text-ink">How we worked this out</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Every price comes from the provider&apos;s official pricing page, checked {checkedOn}.{" "}
            <a href={SITE.pricingSourcesUrl} className={link}>
              See every source
            </a>
            .
          </li>
          <li>
            Quality ratings come from public benchmark scores.{" "}
            <a href={SITE.modelTiersUrl} className={link}>
              How models are rated
            </a>
            .
          </li>
          <li>
            Routing assumes {percent(ROUTING_EASY_SHARE)} of requests are easy, based on the RouteLLM study. Meterline&apos;s{" "}
            {percent(METERLINE_DISCOUNT)} is a flat estimate.
          </li>
          <li>Costs are for a 30-day month and prompts up to 100,000 tokens. The maths is fixed code, not an AI guess.</li>
        </ul>
      </div>
    </section>
  );
}
