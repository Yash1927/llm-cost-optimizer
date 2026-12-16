// "Where the savings come from", as a waterfall on the dark surface: today's bill, each move taking
// its share off in order, then the new bill. Every amount is printed beside its bar, hover or focus
// explains the step, and the same numbers are available as a table.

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
  /** The bar runs from `from` to `to`, in dollars a month. */
  from: number;
  to: number;
}

const BAR: Record<Kind, string> = {
  today: "bg-today origin-left",
  saving: "bg-lime origin-right",
  after: "bg-snow origin-left",
  meterline: "hatch origin-right",
};

function rowsFor(t: CostSteps): Row[] {
  const before: Record<Lever, number> = { model: t.current, routing: t.afterModel, caching: t.afterRouting, wait: t.afterCaching };
  const after: Record<Lever, number> = { model: t.afterModel, routing: t.afterRouting, caching: t.afterCaching, wait: t.afterWait };
  return [
    { key: "today", label: "Bill today", note: "What these workloads cost now, at list prices.", kind: "today", from: 0, to: t.current },
    ...LEVERS.map((lever): Row => ({ key: lever, label: LEVER_LABELS[lever], note: LEVER_NOTES[lever], kind: "saving", from: after[lever], to: before[lever] })),
    { key: "after", label: "New bill", note: "What you would pay after the moves above.", kind: "after", from: 0, to: t.afterWait },
    { key: "meterline", label: "Meterline", note: "Optional. Committed plans, a flat 20% off the new bill.", kind: "meterline", from: t.withMeterline, to: t.afterWait },
  ];
}

const isTotal = (row: Row) => row.kind === "today" || row.kind === "after";

function amountText(row: Row): string {
  const amount = row.to - row.from;
  if (isTotal(row)) return usd(row.to);
  return amount > 0.005 ? `−${usd(amount)}` : "$0";
}

export function SavingsChart({ totals }: { totals: CostSteps }) {
  const rows = rowsFor(totals);
  const scale = totals.current > 0 ? 100 / totals.current : 0;

  return (
    <div>
      <ul className="space-y-1">
        {rows.map((row, i) => {
          const amount = row.to - row.from;
          const share = totals.current > 0 ? amount / totals.current : 0;
          const used = amount > 0.005;
          const style = { left: `${row.from * scale}%`, width: used ? `max(${amount * scale}%, 4px)` : "0", "--i": i } as CSSProperties;

          return (
            <li
              key={row.key}
              tabIndex={0}
              aria-label={`${row.label}: ${amountText(row)} a month${row.kind === "saving" ? `, ${percent(share)} of today's bill` : ""}. ${row.note}`}
              className={`group relative grid grid-cols-[6.5rem_1fr_4.75rem] items-center gap-3 rounded-xl px-2 py-2.5 outline-none hover:bg-night-3/70 focus-visible:bg-night-3 sm:grid-cols-[9rem_1fr_6rem] ${row.kind === "after" ? "mt-2 border-t border-night-line pt-4" : ""}`}
            >
              <span className={`text-[14px] ${isTotal(row) ? "font-semibold text-snow" : "text-ash"}`}>
                {row.label}
                {row.kind === "meterline" && <span className="block text-[11px] text-ash-dim">optional</span>}
              </span>
              <span className="relative h-5 rounded-md bg-night-3/80" aria-hidden>
                <span className={`animate-grow absolute top-0 h-5 rounded-md transition-[left,width] duration-500 ${BAR[row.kind]}`} style={style} />
              </span>
              <span className={`text-right font-mono text-[13px] tabular-nums ${row.kind === "saving" && used ? "text-lime" : isTotal(row) ? "font-medium text-snow" : "text-ash"}`}>
                {amountText(row)}
              </span>

              <span
                aria-hidden
                className="pointer-events-none absolute bottom-full left-1/2 z-10 w-64 -translate-x-1/2 rounded-xl border border-night-line bg-night px-3.5 py-3 text-[12px] leading-relaxed text-ash opacity-0 shadow-2xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <strong className="block font-mono text-[13px] font-medium text-snow">
                  {amountText(row)} a month{row.kind === "saving" && used && ` · ${percent(share)}`}
                </strong>
                {row.note}
              </span>
            </li>
          );
        })}
      </ul>

      <details className="mt-5 border-t border-night-line pt-4">
        <summary className="cursor-pointer text-[13px] text-ash-dim transition-colors hover:text-snow">Show as a table</summary>
        <table className="mt-3 w-full text-left text-[14px]">
          <thead className="text-[12px] text-ash-dim">
            <tr>
              <th className="py-2 font-normal">Step</th>
              <th className="py-2 text-right font-normal">Takes off</th>
              <th className="py-2 text-right font-normal">Bill after</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[13px] tabular-nums text-ash">
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-night-line">
                <td className="py-2 font-sans text-[14px] text-snow">{row.label}</td>
                <td className="py-2 text-right">{isTotal(row) ? "–" : usd(row.to - row.from)}</td>
                <td className="py-2 text-right">{usd(isTotal(row) ? row.to : row.from)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
