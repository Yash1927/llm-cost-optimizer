// First screen, on the dark surface: what the tool does in one line, one clear action, and a real
// worked example (run through the same engine) so people see the payoff before typing anything.

import { BillReceipt } from "@/components/results/Receipt";
import { button, container } from "@/components/ui/styles";
import { CATALOG_VERSION, MODELS, PROVIDER_NAMES } from "@/lib/catalog/models";
import { percent, usd } from "@/lib/format";
import { EXAMPLE_RESULT as example, EXAMPLE_SHARE as exampleShare } from "./example";
import { TokenField } from "./TokenField";

const checkedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
  new Date(CATALOG_VERSION),
);

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-night text-snow">
      <TokenField />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-night via-night/85 to-night/20" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-night to-transparent" />

      <div className={`${container} relative grid items-center gap-14 pt-32 pb-20 sm:pt-40 lg:grid-cols-[1.1fr_1fr] lg:pb-28`}>
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-night-line bg-night-2/80 px-3.5 py-1.5 text-[13px] text-ash">
            <span aria-hidden className="animate-pulse-dot size-1.5 rounded-full bg-lime" />
            Free tool by Meterline · No sign-up
          </p>
          <h1 className="mt-7 font-display text-[54px] leading-[0.92] font-extrabold tracking-[-0.035em] text-balance font-stretch-condensed sm:text-[80px] xl:text-[92px]">
            Find the <span className="text-lime">waste</span> in your LLM bill.
          </h1>
          <p className="mt-7 max-w-[30rem] text-[18px] leading-relaxed text-pretty text-ash">
            Tell us which models you use and roughly how much. We show what to switch, cache and batch, and exactly how much you save.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#workload" className={button.lime}>
              Check my bill <span aria-hidden>→</span>
            </a>
            <a href="#how-it-works" className={button.ghostDark}>
              How it works
            </a>
          </div>
          <p className="mt-8 font-mono text-[12px] text-ash-dim">
            {MODELS.length} models · {Object.keys(PROVIDER_NAMES).length} providers · prices checked {checkedOn}
          </p>
        </div>

        <figure className="animate-rise relative [--i:2]">
          <div className="glow rounded-3xl border border-night-line bg-night-2/90 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <figcaption className="eyebrow text-ash-dim">Example result</figcaption>
              <span className="rounded-full bg-lime/10 px-2.5 py-1 font-mono text-[11px] text-lime">2 workloads</span>
            </div>
            <p className="mt-5 text-[15px] text-ash">This team could save</p>
            <p className="font-display text-[64px] leading-none font-extrabold tracking-[-0.03em] text-lime font-stretch-condensed sm:text-[76px]">
              {usd(example.annualSaving)}
            </p>
            <p className="mt-1 text-[15px] text-ash">
              a year: {usd(example.monthlySaving)} off a {usd(example.totals.current)} monthly bill ({percent(exampleShare)})
            </p>

            <div className="mt-6 space-y-2" aria-hidden>
              <div className="flex items-center gap-3">
                <span className="w-12 font-mono text-[11px] text-ash-dim">Now</span>
                <span className="h-2.5 flex-1 rounded-full bg-today" />
              </div>
              <div className="flex items-center gap-3">
                <span className="w-12 font-mono text-[11px] text-ash-dim">After</span>
                <span className="h-2.5 rounded-full bg-lime" style={{ width: `calc((100% - 3.75rem) * ${1 - exampleShare})` }} />
              </div>
            </div>

            <div className="mt-6 border-t border-night-line pt-5">
              <p className="eyebrow mb-3 text-ash-dim">Their bill per month, at list prices</p>
              <BillReceipt totals={example.totals} savings={example.savings} />
            </div>
          </div>
          <p className="mt-3 text-center font-mono text-[11px] text-ash-dim">
            A coding assistant on Claude Fable 5.2 and nightly summaries on Gemini 4 Carbon.
          </p>
        </figure>
      </div>
    </section>
  );
}
