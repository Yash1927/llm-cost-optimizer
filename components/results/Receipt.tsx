// A bill printed like a receipt: label, dotted leader, amount. Used on dark surfaces by both the
// home page example and the real results, so the promise and the result look the same.

import { LEVERS, type CostSteps, type Lever } from "@/lib/engine/types";
import { receipt } from "@/lib/format";
import { LEVER_LABELS } from "./labels";

interface RowProps {
  label: string;
  amount: number;
  /** A saving: printed with a minus sign, in lime when it is not zero. */
  saving?: boolean;
  strong?: boolean;
}

export function ReceiptRow({ label, amount, saving, strong }: RowProps) {
  const zero = Math.abs(amount) < 0.005;
  const value = saving ? (zero ? receipt(0) : `−${receipt(amount)}`) : receipt(amount);
  return (
    <div className={`flex items-baseline py-1 ${strong ? "font-medium text-snow" : "text-ash"}`}>
      <dt className="shrink-0">{label}</dt>
      <span className="leader text-ash-dim" aria-hidden />
      <dd className={`shrink-0 tabular-nums ${saving && !zero ? "text-lime" : ""} ${saving && zero ? "text-ash-dim" : ""}`}>{value}</dd>
    </div>
  );
}

/** Today's bill, what each move takes off in order, and the new bill. */
export function BillReceipt({ totals, savings }: { totals: CostSteps; savings: Record<Lever, number> }) {
  return (
    <dl className="font-mono text-[13px] leading-relaxed sm:text-[14px]">
      <ReceiptRow label="Current bill" amount={totals.current} strong />
      {LEVERS.map((lever) => (
        <ReceiptRow key={lever} label={LEVER_LABELS[lever]} amount={savings[lever]} saving />
      ))}
      <div className="my-2.5 border-t border-dashed border-night-line" aria-hidden />
      <ReceiptRow label="New bill" amount={totals.afterWait} strong />
    </dl>
  );
}
