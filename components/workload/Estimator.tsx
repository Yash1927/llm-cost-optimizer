"use client";

// The tool: the workload form on the light surface, then the savings plan on the dark one.
// The cost engine is plain TypeScript, so results are worked out in the browser and stay in step
// with the form once shown.

import { useMemo, useRef, useState } from "react";
import { Results } from "@/components/results/Results";
import { SectionHeading } from "@/components/site/SectionHeading";
import { button } from "@/components/ui/styles";
import { analyzeWorkload } from "@/lib/engine/analyze";
import type { WorkloadLine } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import { newLine } from "@/lib/workload/defaults";
import { LIMITS } from "@/lib/workload/schema";
import { setWorkload, useWorkload } from "@/lib/workload/store";
import { WorkloadCard } from "./WorkloadCard";

const isExample = (lines: WorkloadLine[]) => lines.every((line) => line.id.startsWith("example-"));

export function Estimator() {
  const lines = useWorkload();
  // The day prices are looked up for. Set when results are asked for, never during render.
  const [asOf, setAsOf] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const result = useMemo(() => (asOf ? analyzeWorkload(lines, asOf) : null), [lines, asOf]);

  const update = (next: WorkloadLine) => setWorkload(lines.map((line) => (line.id === next.id ? next : line)));
  const remove = (id: string) => setWorkload(lines.filter((line) => line.id !== id));
  const add = () => setWorkload([...lines, newLine(crypto.randomUUID())]);
  const startBlank = () => setWorkload([newLine(crypto.randomUUID())]);

  const showResults = () => {
    setAsOf(new Date().toISOString().slice(0, 10));
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" }));
  };

  return (
    <>
      <section id="workload" aria-labelledby="workload-title" className="scroll-mt-4 border-t border-line bg-mist pt-20 pb-24 sm:pt-24">
        <div className="mx-auto w-full max-w-4xl px-5 sm:px-8">
          <SectionHeading
            id="workload-title"
            kicker="Step 1 · Your usage"
            title="What do you use LLMs for?"
            text="Add a card for each job, like a support bot or nightly summaries. Rough numbers are fine."
          />

          {isExample(lines) && (
            <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-lime-deep/20 bg-lime-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[15px] text-ink">
                <span className="font-semibold">This is an example</span> so you can see how it works. Change anything, or start fresh.
              </p>
              <button type="button" onClick={startBlank} className={`${button.ghostLight} h-10 shrink-0 px-5 text-[14px]`}>
                Start blank
              </button>
            </div>
          )}

          <form
            className="mt-8"
            onSubmit={(event) => {
              event.preventDefault();
              showResults();
            }}
          >
            <div className="space-y-5">
              {lines.map((line, i) => (
                <WorkloadCard key={line.id} line={line} index={i} canRemove={lines.length > 1} onChange={update} onRemove={() => remove(line.id)} />
              ))}
            </div>

            {lines.length < LIMITS.lines ? (
              <button
                type="button"
                onClick={add}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line-strong py-5 text-[15px] font-medium text-muted transition hover:border-night hover:text-ink focus-visible:ring-4 focus-visible:ring-night/10 focus-visible:outline-none"
              >
                <span aria-hidden className="text-[20px] leading-none">+</span> Add another workload
              </button>
            ) : (
              <p className="mt-5 text-center text-[14px] text-faint">You can compare up to {LIMITS.lines} workloads.</p>
            )}

            <div className="mt-10 flex flex-col items-center gap-3 text-center">
              <button type="submit" className={`${button.dark} w-full sm:w-auto sm:px-10`}>
                Show my savings <span aria-hidden className="text-lime">→</span>
              </button>
              <p className="text-[13px] text-faint">Instant and free. Worked out in your browser, nothing is sent.</p>
            </div>
          </form>
        </div>
      </section>

      {/* Screen readers hear one short line when results change, not the whole page on every keystroke. */}
      <p className="sr-only" aria-live="polite">
        {result ? `Results updated. You could save ${usd(result.annualSaving)} a year.` : ""}
      </p>
      <div ref={resultsRef} className="scroll-mt-0">
        {result && <Results result={result} />}
      </div>
    </>
  );
}
