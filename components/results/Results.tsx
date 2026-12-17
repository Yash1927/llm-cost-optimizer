// The savings plan, on the dark surface: the yearly saving as the hero number, the bill line by line,
// what Meterline would add, where the savings come from, and every workload on its own.

import Link from "next/link";
import { SectionHeading } from "@/components/site/SectionHeading";
import { button, container, linkDark } from "@/components/ui/styles";
import { CATALOG_VERSION } from "@/lib/catalog/models";
import { METERLINE_DISCOUNT, ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import type { WorkloadLine, WorkloadResult } from "@/lib/engine/types";
import { percent, usd } from "@/lib/format";
import { SITE } from "@/lib/site";
import { CountUp } from "./CountUp";
import { BillReceipt, ReceiptRow } from "./Receipt";
import { SavingsChart } from "./SavingsChart";
import { SaveReport } from "./SaveReport";
import { WorkloadResult as WorkloadResultCard } from "./WorkloadResult";

const checkedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
  new Date(CATALOG_VERSION),
);

const card = "rounded-3xl border border-night-line bg-night-2";

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-night-line bg-night-3/60 px-3 py-3 sm:px-4 sm:py-3.5">
      <p className="text-[12px] text-ash-dim">{label}</p>
      <p className={`mt-1 font-mono text-[15px] font-medium tabular-nums sm:text-[20px] ${accent ? "text-lime" : "text-snow"}`}>
        <CountUp value={value} format={usd} />
      </p>
    </div>
  );
}

function MeterlineCard({ result }: { result: WorkloadResult }) {
  const high = result.verdict === "high";
  return (
    <div className={`${card} grid gap-6 p-6 sm:p-8 md:grid-cols-[1.6fr_1fr] md:items-center ${high ? "glow" : ""}`}>
      <div>
        <p className="eyebrow text-lime">{high ? "Worth a conversation" : "One more option"}</p>
        <h3 className="mt-2 font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">
          {high ? "Savings this size are worth a call with Meterline." : "Meterline can take a little more off."}
        </h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ash">
          Meterline, the team behind this free tool, sells committed-use LLM capacity at a discount (we assume a flat {percent(METERLINE_DISCOUNT)}) and
          runs a routing gateway that sends each request to the cheapest model that can handle it. The discount is shown on its own because it is a deal
          you sign, not a change you make, and it is an estimate, not a quote.
        </p>
      </div>
      <div className="rounded-2xl bg-night px-5 py-5 text-center">
        <p className="text-[13px] text-ash-dim">Extra saving on top</p>
        <p className="mt-1 font-display text-[40px] leading-none font-extrabold text-lime font-stretch-condensed">{usd(result.meterlineSaving)}</p>
        <p className="mt-1 text-[13px] text-ash">a month, {usd(result.meterlineSaving * 12)} a year</p>
      </div>
    </div>
  );
}

function LeanCard({ result }: { result: WorkloadResult }) {
  const share = result.totals.current > 0 ? result.monthlySaving / result.totals.current : 0;
  return (
    <div className={`${card} p-6 sm:p-8`}>
      <p className="eyebrow text-lime">Honest verdict</p>
      <h3 className="mt-2 font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">Your setup is already lean.</h3>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ash">
        {result.monthlySaving < 50
          ? `We found ${usd(result.monthlySaving)} a month to save. That is probably not worth changing anything for.`
          : `You would save ${percent(share)} of your bill. Your models already fit your quality bar, so a migration may not pay for itself.`}{" "}
        Prices keep falling, so it is worth checking again in a few months.
      </p>
    </div>
  );
}

interface ResultsProps {
  result: WorkloadResult;
  /** The workload behind the result, needed to save or share it. Leave out on a shared report page. */
  lines?: WorkloadLine[];
  /** Shown on someone else's shared link: no save panel, and an invitation to check your own bill. */
  shared?: boolean;
}

export function Results({ result, lines, shared }: ResultsProps) {
  const { totals } = result;
  const share = totals.current > 0 ? result.monthlySaving / totals.current : 0;

  return (
    <section id="statement" aria-labelledby="statement-title" className="bg-night py-20 text-snow sm:py-24">
      <div className={`${container} space-y-6`}>
        <SectionHeading
          id="statement-title"
          tone="dark"
          kicker={shared ? "Shared savings report" : "Step 2 · Your savings plan"}
          title={shared ? "Here is what this team could save." : "Here is what you could save."}
          text={
            <>
              Prices checked {checkedOn} from official pages.{" "}
              <a href={SITE.pricingSourcesUrl} className={linkDark}>
                See every source
              </a>
              .
            </>
          }
        />

        <div className="grid gap-6 pt-6 lg:grid-cols-[1.25fr_1fr]">
          <div className={`${card} glow animate-rise flex flex-col justify-between gap-8 p-6 sm:p-8`}>
            <div>
              <p className="text-[15px] text-ash">You could save</p>
              <p className="mt-1 font-display text-[64px] leading-[0.95] font-extrabold tracking-[-0.035em] text-lime font-stretch-condensed sm:text-[96px]">
                <CountUp value={result.annualSaving} format={usd} />
              </p>
              <p className="mt-2 text-[17px] text-ash">
                a year: {usd(result.monthlySaving)} off your {usd(totals.current)} monthly bill ({percent(share)} less).
              </p>
            </div>
            <div>
              {totals.current > 0 && (
                <div className="mb-4 flex h-3 gap-1" aria-hidden>
                  <span className="rounded-full bg-snow" style={{ flexGrow: totals.afterWait }} />
                  {result.monthlySaving > 0.005 && <span className="rounded-full bg-lime" style={{ flexGrow: result.monthlySaving }} />}
                </div>
              )}
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Today, a month" value={totals.current} />
                <Stat label="After, a month" value={totals.afterWait} />
                <Stat label="Saved, a month" value={result.monthlySaving} accent />
              </div>
            </div>
          </div>

          <div className={`${card} animate-rise p-6 [--i:1] sm:p-8`}>
            <p className="eyebrow text-ash-dim">Your bill per month, line by line</p>
            <div className="mt-4">
              <BillReceipt totals={totals} savings={result.savings} />
            </div>
            <dl className="mt-3 border-t border-dashed border-night-line pt-3 font-mono text-[13px] sm:text-[14px]">
              <ReceiptRow label={`Meterline (−${percent(METERLINE_DISCOUNT)}, optional)`} amount={result.meterlineSaving} saving />
              <ReceiptRow label="With Meterline" amount={totals.withMeterline} />
            </dl>
          </div>
        </div>

        {result.verdict === "low" ? <LeanCard result={result} /> : <MeterlineCard result={result} />}

        {lines && !shared && <SaveReport lines={lines} result={result} />}

        {shared && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-lime p-6 text-night sm:flex-row sm:items-center sm:p-8">
            <div>
              <h3 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">What would your team save?</h3>
              <p className="mt-1 text-[15px] text-night/75">Free, no sign-up, about two minutes.</p>
            </div>
            <Link href="/#workload" className={`${button.dark} shrink-0`}>
              Check my bill <span aria-hidden>→</span>
            </Link>
          </div>
        )}

        <div className={`${card} p-6 sm:p-8`}>
          <h3 className="font-display text-[26px] font-extrabold tracking-[-0.02em] font-stretch-condensed">Where the savings come from</h3>
          <p className="mt-1 mb-6 text-[15px] text-ash">Applied in this order, each on what the step before it left, so nothing is counted twice.</p>
          <SavingsChart totals={totals} />
        </div>

        <div className="pt-6">
          <h3 className="font-display text-[26px] font-extrabold tracking-[-0.02em] font-stretch-condensed">Workload by workload</h3>
          <div className="mt-5 space-y-5">
            {result.lines.map((line, i) => (
              <WorkloadResultCard key={line.line.id} result={line} index={i} />
            ))}
          </div>
        </div>

        <ul className="space-y-1 pt-4 text-[13px] leading-relaxed text-ash-dim">
          <li>Routing assumes {percent(ROUTING_EASY_SHARE)} of requests are easy (RouteLLM study). Costs are for a 30-day month and prompts up to 100,000 tokens.</li>
          <li>The maths is fixed code, not an AI guess: the same inputs always give the same answer.</li>
        </ul>
      </div>
    </section>
  );
}
