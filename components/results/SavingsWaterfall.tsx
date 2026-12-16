// "Where the savings come from": today's bill, each lever taking its share off in order, then the new bill.
// Plain HTML bars, so it is light, responsive and readable by screen readers. Every value is printed
// next to its bar, hover or focus shows a short explanation, and the same numbers are in a table.

import type { CSSProperties } from "react";
import { LEVERS, type CostSteps, type Lever } from "@/lib/engine/types";
import { percent, usd } from "@/lib/format";
import { LEVER_LABELS, LEVER_NOTES } from "./labels";

type Kind = "today" | "saving" | "after" | "meterline";

interface Row {
  key: string;
  label: string;
  note: string;
  kind: Kind;
  /** The bar spans from `from` to `to`, in dollars a month. */
  from: number;
  to: number;
}

const BAR_STYLE: Record<Kind, string> = {
  today: "bg-today origin-left",
  saving: "bg-save origin-right",
  after: "bg-ink origin-left",
  meterline: "hatch origin-right",
};

function rowsFor(totals: CostSteps): Row[] {
  const before: Record<Lever, number> = {
    model: totals.current,
    routing: totals.afterModel,
    caching: totals.afterRouting,
    wait: totals.afterCaching,
  };
  const after: Record<Lever, number> = {
    model: totals.afterModel,
    routing: totals.afterRouting,
    caching: totals.afterCaching,
    wait: totals.afterWait,
  };
  return [
    { key: "today", label: "Your bill today", note: "What these workloads cost now, at list prices.", kind: "today", from: 0, to: totals.current },
    ...LEVERS.map((lever): Row => ({ key: lever, label: LEVER_LABELS[lever], note: LEVER_NOTES[lever], kind: "saving", from: after[lever], to: before[lever] })),
    { key: "after", label: "Your new bill", note: "What you would pay after the changes above.", kind: "after", from: 0, to: totals.afterWait },
    {
      key: "meterline",
      label: "With Meterline",
      note: "Optional. Committed capacity through Meterline, a flat 20% off the new bill.",
      kind: "meterline",
      from: totals.withMeterline,
      to: totals.afterWait,
    },
  ];
}

function valueText(row: Row): string {
  const amount = row.to - row.from;
  if (row.kind === "today" || row.kind === "after") return usd(row.to);
  return amount > 0.005 ? `−${usd(amount)}` : "$0";
}

export function SavingsWaterfall({ totals }: { totals: CostSteps }) {
  const rows = rowsFor(totals);
  const scale = totals.current > 0 ? 100 / totals.current : 0;

  return (
    <div>
      <ul className="space-y-1">
        {rows.map((row, i) => {
          const amount = row.to - row.from;
          const width = amount * scale;
          const share = totals.current > 0 ? amount / totals.current : 0;
          const divider = row.kind === "after" || row.kind === "meterline";
          const barStyle = {
            left: `${row.from * scale}%`,
            width: amount > 0 ? `max(${width}%, 3px)` : "0",
            "--i": i,
          } as CSSProperties;

          return (
            <li
              key={row.key}
              tabIndex={0}
              aria-label={`${row.label}: ${valueText(row)} a month${row.kind === "saving" ? `, ${percent(share)} of today's bill` : ""}. ${row.note}`}
              className={`group relative grid grid-cols-[7.5rem_1fr_5rem] items-center gap-3 rounded-lg px-2 py-2 outline-none hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-ink/25 sm:grid-cols-[10rem_1fr_6rem] ${divider ? "mt-2 border-t border-line pt-3" : ""}`}
            >
              <span className={`text-sm ${row.kind === "saving" || row.kind === "meterline" ? "text-muted" : "font-medium text-ink"}`}>
                {row.label}
                {row.kind === "meterline" && <span className="block text-xs text-faint">optional</span>}
              </span>
              <span className="relative h-5" aria-hidden>
                <span
                  className={`animate-grow absolute top-0 h-5 rounded-[4px] transition-[left,width] duration-500 ${BAR_STYLE[row.kind]}`}
                  style={barStyle}
                />
              </span>
              <span className={`text-right text-sm tabular-nums ${row.kind === "saving" && amount > 0.005 ? "font-medium text-save-strong" : "font-semibold text-ink"}`}>
                {valueText(row)}
              </span>

              <span
                aria-hidden
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-64 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-xs leading-relaxed text-stone-200 opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <strong className="block text-sm font-semibold text-white">
                  {valueText(row)} a month
                  {row.kind === "saving" && amount > 0.005 && ` · ${percent(share)} of today`}
                </strong>
                {row.note}
              </span>
            </li>
          );
        })}
      </ul>

      <details className="mt-4 px-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Show as a table</summary>
        <table className="mt-3 w-full text-left">
          <thead className="text-xs text-faint">
            <tr>
              <th className="py-1.5 font-medium">Step</th>
              <th className="py-1.5 text-right font-medium">Saves a month</th>
              <th className="py-1.5 text-right font-medium">Bill after this step</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                <td className="py-1.5">{row.label}</td>
                <td className="py-1.5 text-right">{row.kind === "saving" || row.kind === "meterline" ? usd(row.to - row.from) : "–"}</td>
                <td className="py-1.5 text-right">{usd(row.kind === "today" || row.kind === "after" ? row.to : row.from)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
