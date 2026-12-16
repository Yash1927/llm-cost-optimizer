// One workload's result: today's model next to the recommended one, why, how traffic is split,
// what each lever saves, and the three best options side by side.

import { PROVIDER_NAMES, getModel } from "@/lib/catalog/models";
import { REQUIREMENT_LABELS, TASK_LABELS, TIER_LABELS } from "@/lib/catalog/tasks";
import { ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import { LEVERS, type LineResult, type ModelOption } from "@/lib/engine/types";
import { percent, short, usd, whole } from "@/lib/format";
import { SITE } from "@/lib/site";
import { LEVER_LABELS } from "./labels";

const tag = "ml-2 inline-block rounded-full px-2 py-0.5 align-middle text-[11px] font-medium";

function ModelPanel({ caption, modelId, cost, highlight }: { caption: string; modelId: string; cost: number; highlight?: boolean }) {
  const model = getModel(modelId);
  return (
    <div className={`rounded-xl p-4 ${highlight ? "bg-save-soft ring-1 ring-save/25" : "bg-stone-50"}`}>
      <p className="text-xs font-medium text-faint">{caption}</p>
      <p className="mt-1 font-semibold text-ink">{model.name}</p>
      <p className="text-xs text-faint">{PROVIDER_NAMES[model.provider]}</p>
      <p className="mt-3 text-xl font-semibold tracking-tight text-ink">
        {usd(cost)}
        <span className="ml-1 text-sm font-normal text-muted">a month</span>
      </p>
    </div>
  );
}

/** A thin bar: the part of today's bill that remains, then the part that is saved. */
function SplitBar({ remaining, saved }: { remaining: number; saved: number }) {
  const total = remaining + saved;
  if (total <= 0) return null;
  return (
    <div className="mt-5 flex h-2 gap-0.5" aria-hidden>
      {remaining > 0 && <span className="rounded-full bg-ink" style={{ flexGrow: remaining }} />}
      {saved > 0 && <span className="rounded-full bg-save" style={{ flexGrow: saved }} />}
    </div>
  );
}

function OptionsTable({ options, task }: { options: ModelOption[]; task: LineResult["line"]["task"] }) {
  return (
    <div className="mt-6">
      <h4 className="text-sm font-semibold text-ink">Top {options.length === 1 ? "option" : `${options.length} options`} for this workload</h4>
      <p className="mt-0.5 text-xs text-faint">
        Monthly cost with routing, caching and batch applied where they help.{" "}
        <a href={SITE.modelTiersUrl} className="underline decoration-line-strong underline-offset-2 hover:text-ink">
          How models are rated
        </a>
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="text-xs text-faint">
            <tr>
              <th className="py-2 pr-3 font-medium">Model</th>
              <th className="py-2 pr-3 font-medium">Quality for {TASK_LABELS[task].toLowerCase()}</th>
              <th className="py-2 pr-3 text-right font-medium">A month</th>
              <th className="py-2 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {options.map((option) => {
              const model = getModel(option.modelId);
              return (
                <tr key={option.modelId} className={`border-t border-line align-top ${option.isRecommended ? "bg-save-soft/60" : ""}`}>
                  <td className="py-2.5 pr-3">
                    <span className="font-medium text-ink">{model.name}</span>
                    {option.isRecommended && <span className={`${tag} bg-save-strong text-white`}>Recommended</span>}
                    {option.isCurrent && <span className={`${tag} bg-stone-200 text-ink`}>Today</span>}
                    <span className="block text-xs text-faint">{PROVIDER_NAMES[model.provider]}</span>
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{option.tier ? TIER_LABELS[option.tier] : "Not rated"}</td>
                  <td className="py-2.5 pr-3 text-right font-medium tabular-nums text-ink">{usd(option.monthlyCost)}</td>
                  <td className="py-2.5 text-muted">{option.tradeOff}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LineBreakdown({ result, index }: { result: LineResult; index: number }) {
  const { line, steps } = result;
  const saved = steps.current - steps.afterWait;
  const share = steps.current > 0 ? saved / steps.current : 0;
  const easy = line.requestsPerMonth * ROUTING_EASY_SHARE;
  const usedLevers = LEVERS.filter((lever) => result.savings[lever] > 0.005);

  return (
    <article className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold text-ink">{line.label?.trim() || `Workload ${index + 1}`}</h3>
        <p className="text-sm text-faint">
          {TASK_LABELS[line.task]} · {short(line.requestsPerMonth)} requests a month · {REQUIREMENT_LABELS[line.quality]}
        </p>
      </header>

      <div className="mt-5 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <ModelPanel caption="Today" modelId={line.modelId} cost={steps.current} />
        <span aria-hidden className="hidden text-xl text-faint sm:block">
          →
        </span>
        <ModelPanel caption={saved > 0.005 ? "Recommended" : "Keep"} modelId={result.chosenModelId} cost={steps.afterWait} highlight={saved > 0.005} />
      </div>

      <SplitBar remaining={steps.afterWait} saved={Math.max(saved, 0)} />
      <p className="mt-2 text-sm text-ink">
        {saved > 0.005 ? (
          <>
            <strong className="font-semibold text-save-strong">Saves {usd(saved)} a month</strong>
            <span className="text-muted"> · {percent(share)} less</span>
          </>
        ) : (
          <span className="text-muted">No saving found for this workload.</span>
        )}
      </p>

      <p className="mt-4 text-[15px] leading-relaxed text-ink">{result.reason}</p>

      {result.routedModelId && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Routing split: {percent(1 - ROUTING_EASY_SHARE)} of requests ({whole(line.requestsPerMonth - easy)}) stay on{" "}
          {getModel(result.chosenModelId).name}, {percent(ROUTING_EASY_SHARE)} ({whole(easy)}) go to {getModel(result.routedModelId).name}.
        </p>
      )}

      {usedLevers.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-2 text-sm">
          {usedLevers.map((lever) => (
            <div key={lever} className="flex gap-1.5 rounded-lg bg-stone-50 px-3 py-1.5">
              <dt className="text-muted">{LEVER_LABELS[lever]}</dt>
              <dd className="font-medium tabular-nums text-ink">−{usd(result.savings[lever])}</dd>
            </div>
          ))}
        </dl>
      )}

      <OptionsTable options={result.options} task={line.task} />
    </article>
  );
}
