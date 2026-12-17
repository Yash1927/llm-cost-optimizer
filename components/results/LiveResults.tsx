"use client";

// Works out the savings plan and renders it. Loaded on demand (next/dynamic in the Estimator), so the
// cost engine, the price list's tiers and the results UI are not downloaded until someone asks for results.

import { useMemo } from "react";
import { analyzeWorkload } from "@/lib/engine/analyze";
import type { WorkloadLine } from "@/lib/engine/types";
import { Results } from "./Results";

export default function LiveResults({ lines, asOf }: { lines: WorkloadLine[]; asOf: string }) {
  const result = useMemo(() => analyzeWorkload(lines, asOf), [lines, asOf]);
  return <Results result={result} lines={lines} />;
}
