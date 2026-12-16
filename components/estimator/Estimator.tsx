"use client";

// The tool itself: the workload form, then the results. The cost engine is plain TypeScript,
// so results are worked out right here in the browser, instantly, and stay in step with the form.

import { useMemo, useRef, useState } from "react";
import { Results } from "@/components/results/Results";
import { analyzeWorkload } from "@/lib/engine/analyze";
import type { WorkloadLine } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import { newLine } from "@/lib/workload/defaults";
import { LIMITS } from "@/lib/workload/schema";
import { setWorkload, useWorkload } from "@/lib/workload/store";
import { LineEditor } from "./LineEditor";

const isExample = (lines: WorkloadLine[]) => lines.every((line) => line.id.startsWith("example-"));

export function Estimator() {
  const lines = useWorkload();
  // The day prices are looked up for. Set when results are first asked for, never during render.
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
    <div className="space-y-16">
      <section aria-labelledby="workload-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="workload-title" className="text-2xl font-semibold tracking-tight text-ink">
              Your workload
            </h2>
            <p className="mt-1 text-muted">One card per job you run on an LLM. Rough numbers are fine.</p>
          </div>
          {isExample(lines) && (
            <p className="text-sm text-muted">
              This is an example.{" "}
              <button type="button" onClick={startBlank} className="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink">
                Start blank
              </button>
            </p>
          )}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            showResults();
          }}
        >
          <div className="space-y-5">
            {lines.map((line, i) => (
              <LineEditor
                key={line.id}
                line={line}
                index={i}
                canRemove={lines.length > 1}
                onChange={update}
                onRemove={() => remove(line.id)}
              />
            ))}
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {lines.length < LIMITS.lines ? (
              <button
                type="button"
                onClick={add}
                className="rounded-xl border border-dashed border-line-strong px-5 py-3 text-sm font-medium text-muted transition-colors hover:border-ink hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:outline-none"
              >
                + Add another workload
              </button>
            ) : (
              <p className="text-sm text-faint">You can compare up to {LIMITS.lines} workloads.</p>
            )}
            <button
              type="submit"
              className="rounded-xl bg-ink px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-stone-800 focus-visible:ring-4 focus-visible:ring-ink/25 focus-visible:outline-none active:scale-[0.98]"
            >
              Show my savings
            </button>
          </div>
        </form>
      </section>

      {/* Screen readers hear one short line when results change, not the whole page on every keystroke. */}
      <p className="sr-only" aria-live="polite">
        {result ? `Results updated. You could save ${usd(result.annualSaving)} a year.` : ""}
      </p>
      <div ref={resultsRef} className="scroll-mt-6">
        {result && <Results result={result} />}
      </div>
    </div>
  );
}
