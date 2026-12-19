// One workload's result on the dark surface: from today's model to the recommended one, why,
// how traffic is split, what each move saves, and the three best options side by side.

import { linkDark } from "@/components/ui/styles";
import { PROVIDER_NAMES, getModel } from "@/lib/catalog/models";
import { REQUIREMENT_LABELS, TASK_LABELS, TIER_LABELS } from "@/lib/catalog/tasks";
import { scoreOf, tierOf } from "@/lib/catalog/tiers";
import { ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import { LEVERS, type LineResult, type ModelOption, type OptionRole } from "@/lib/engine/types";
import { percent, short, usd, whole } from "@/lib/format";
import { SITE } from "@/lib/site";
import { LEVER_LABELS, OPTION_ROLE_LABELS } from "./labels";

function ModelBox({ caption, modelId, detail, cost, highlight }: { caption: string; modelId: string; detail?: string; cost: number; highlight?: boolean }) {
  const model = getModel(modelId);
  return (
    <div className={`rounded-2xl p-5 ${highlight ? "bg-lime text-night" : "border border-night-line bg-night-3/60"}`}>
      <p className={`text-[12px] ${highlight ? "text-night/70" : "text-ash-dim"}`}>{caption}</p>
      <p className="mt-1 text-[17px] font-semibold">{model.name}</p>
      <p className={`text-[13px] ${highlight ? "text-night/70" : "text-ash-dim"}`}>
        {PROVIDER_NAMES[model.provider]}
        {detail ? ` · ${detail}` : ""}
      </p>
      <p className={`mt-4 font-mono text-[22px] font-medium tabular-nums ${!highlight ? "text-ash line-through decoration-ash-dim/70" : ""}`}>
        {usd(cost)}
        <span className={`ml-1 text-[13px] font-normal no-underline ${highlight ? "text-night/70" : "text-ash-dim"}`}>/mo</span>
      </p>
    </div>
  );
}

/** A short "why it is here" note under the model name; the pick and today's model already have badges. */
function roleNote(role: OptionRole, isRecommended: boolean, isCurrent: boolean): string {
  if (isRecommended || isCurrent) return "";
  return ` · ${OPTION_ROLE_LABELS[role]}`;
}

function OptionsTable({ options, task }: { options: ModelOption[]; task: LineResult["line"]["task"] }) {
  return (
    <div className="mt-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h5 className="text-[15px] font-semibold text-snow">Top {options.length === 1 ? "option" : `${options.length} options`}</h5>
        <a href={SITE.modelTiersUrl} className={`text-[13px] text-ash-dim ${linkDark}`}>
          How models are rated
        </a>
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-night-line">
        <table className="w-full min-w-[34rem] text-left text-[14px]">
          <thead className="bg-night-3/60 text-[12px] text-ash-dim">
            <tr>
              <th className="px-4 py-2.5 font-normal">Model</th>
              <th className="px-4 py-2.5 font-normal">Score for {TASK_LABELS[task].toLowerCase()}</th>
              <th className="px-4 py-2.5 text-right font-normal">A month</th>
              <th className="px-4 py-2.5 font-normal">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {options.map((option) => {
              const model = getModel(option.modelId);
              return (
                <tr key={option.modelId} className={`border-t border-night-line align-top ${option.isRecommended ? "bg-lime/[0.06]" : ""}`}>
                  <td className="px-4 py-3">
                    <span className="font-medium text-snow">{model.name}</span>
                    {option.isRecommended && <span className="ml-2 rounded-full bg-lime px-2 py-0.5 align-[1px] text-[11px] font-semibold text-night">Best pick</span>}
                    {option.isCurrent && <span className="ml-2 rounded-full border border-night-line px-2 py-0.5 align-[1px] text-[11px] text-ash">Today</span>}
                    <span className="block text-[12px] text-ash-dim">
                      {PROVIDER_NAMES[model.provider]}
                      {roleNote(option.role, option.isRecommended, option.isCurrent)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ash">
                    {option.score === null ? "Not rated" : `${Math.round(option.score)}/100`}
                    <span className="block text-[12px] text-ash-dim">{option.tier ? TIER_LABELS[option.tier] : option.score === null ? "No public results" : "Below Basic"}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums text-snow">{usd(option.monthlyCost)}</td>
                  <td className="px-4 py-3 text-ash">{option.tradeOff}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WorkloadResult({ result, index }: { result: LineResult; index: number }) {
  const { line, steps } = result;
  const saved = steps.current - steps.afterWait;
  const changed = saved > 0.005;
  const share = steps.current > 0 ? saved / steps.current : 0;
  const easy = line.requestsPerMonth * ROUTING_EASY_SHARE;
  const usedLevers = LEVERS.filter((lever) => result.savings[lever] > 0.005);
  const tier = tierOf(result.chosenModelId, line.task);
  const score = scoreOf(result.chosenModelId, line.task);

  return (
    <article className="rounded-3xl border border-night-line bg-night-2 p-6 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h4 className="font-display text-[26px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">{line.label?.trim() || `Workload ${index + 1}`}</h4>
          <p className="mt-1 text-[13px] text-ash-dim">
            {TASK_LABELS[line.task]} · {short(line.requestsPerMonth)} requests a month · {REQUIREMENT_LABELS[line.quality]}
          </p>
        </div>
        {changed ? (
          <span className="rounded-full bg-lime/10 px-3.5 py-1.5 font-mono text-[13px] text-lime">
            −{usd(saved)}/mo · {percent(share)}
          </span>
        ) : (
          <span className="rounded-full border border-night-line px-3.5 py-1.5 text-[13px] text-ash">Already the best fit</span>
        )}
      </header>

      <div className="mt-6 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        {changed ? (
          <>
            <ModelBox caption="Today" modelId={line.modelId} cost={steps.current} />
            <span aria-hidden className="hidden size-9 place-items-center justify-self-center rounded-full border border-night-line text-lime sm:grid">
              →
            </span>
            <ModelBox caption="Switch to" modelId={result.chosenModelId} detail={score !== null && tier ? `${Math.round(score)}/100 for this task (${TIER_LABELS[tier]})` : undefined} cost={steps.afterWait} highlight />
          </>
        ) : (
          <div className="sm:col-span-3">
            <ModelBox caption="Keep" modelId={result.chosenModelId} cost={steps.afterWait} highlight />
          </div>
        )}
      </div>

      <p className="mt-6 max-w-3xl text-[16px] leading-relaxed text-snow">{result.reason}</p>

      {result.routedModelId && (
        <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-ash">
          Routing split: {percent(1 - ROUTING_EASY_SHARE)} of requests ({whole(line.requestsPerMonth - easy)}) stay on {getModel(result.chosenModelId).name},{" "}
          {percent(ROUTING_EASY_SHARE)} ({whole(easy)}) go to {getModel(result.routedModelId).name}.
        </p>
      )}

      {usedLevers.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {usedLevers.map((lever) => (
            <li key={lever} className="rounded-full border border-night-line bg-night-3/60 px-3.5 py-1.5 text-[13px] text-ash">
              {LEVER_LABELS[lever]} <span className="font-mono text-lime">−{usd(result.savings[lever])}</span>
            </li>
          ))}
        </ul>
      )}

      <OptionsTable options={result.options} task={line.task} />
    </article>
  );
}
