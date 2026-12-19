"use client";

// One workload as a card: four plain questions up front, the technical settings folded away under
// "Fine-tune" with sensible defaults already filled in.

import { useId } from "react";
import { CardChoice, EstimateBadge, NumberField, SelectField, ShareSlider, SwitchField } from "@/components/ui/fields";
import { MODELS, PROVIDER_NAMES, getModel } from "@/lib/catalog/models";
import type { TaskType } from "@/lib/catalog/tasks";
import type { ProviderId } from "@/lib/catalog/types";
import { ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import type { WorkloadLine } from "@/lib/engine/types";
import { percent, pricePerMillion, short } from "@/lib/format";
import type { InferableField } from "@/lib/intake/schema";
import { withTask } from "@/lib/workload/defaults";
import { LIMITS } from "@/lib/workload/schema";
import { QUALITY_CHOICES, REQUEST_PRESETS, TASK_CHOICES } from "./copy";

const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))] as ProviderId[];

interface WorkloadCardProps {
  line: WorkloadLine;
  index: number;
  canRemove: boolean;
  onChange: (line: WorkloadLine) => void;
  onRemove: () => void;
  /** Fields the AI helper filled in that the person has not touched yet. */
  estimated?: readonly InferableField[];
}

export function WorkloadCard({ line, index, canRemove, onChange, onRemove, estimated = [] }: WorkloadCardProps) {
  const isEstimate = (field: InferableField) => estimated.includes(field);
  const tuningEstimated = (["inputTokens", "outputTokens", "prefixShare", "waitShare"] as const).some(isEstimate);
  const nameId = useId();
  const set = <K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) => onChange({ ...line, [key]: value });
  const fallbackName = `Workload ${index + 1}`;
  const provider = PROVIDER_NAMES[getModel(line.modelId).provider];
  const tuning = `${short(line.inputTokens)} in · ${short(line.outputTokens)} out · ${percent(line.prefixShare)} repeated${line.alreadyCaching ? " (cached)" : ""} · ${percent(line.waitShare)} can wait`;

  return (
    <fieldset className="animate-rise overflow-hidden rounded-3xl border border-line bg-card shadow-[0_1px_2px_rgb(13_15_12/0.04),0_12px_32px_-16px_rgb(13_15_12/0.12)]">
      <legend className="sr-only">{line.label?.trim() || fallbackName}</legend>

      <div className="flex items-center gap-3 border-b border-line bg-mist/60 px-5 py-3.5 sm:px-7">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-night font-mono text-[12px] font-medium text-lime">
          {index + 1}
        </span>
        <label htmlFor={nameId} className="sr-only">
          Name of this workload (optional)
        </label>
        <input
          id={nameId}
          value={line.label ?? ""}
          maxLength={LIMITS.labelLength}
          placeholder={`${fallbackName}: give it a name (optional)`}
          onChange={(event) => set("label", event.target.value)}
          className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-1 font-display text-[20px] font-bold tracking-[-0.01em] font-stretch-semi-condensed outline-none placeholder:font-sans placeholder:text-[15px] placeholder:font-normal placeholder:text-faint focus-visible:ring-4 focus-visible:ring-night/10"
        />
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 rounded-full px-3 py-1.5 text-[13px] text-faint transition hover:bg-danger/10 hover:text-danger focus-visible:ring-4 focus-visible:ring-night/10 focus-visible:outline-none"
          >
            Remove
          </button>
        )}
      </div>

      <div className="space-y-8 px-5 py-7 sm:px-7">
        <SelectField estimated={isEstimate("modelId")} title="Which model do you use now?" hint="Prices are per million tokens: what you send in / what comes back." value={line.modelId} onChange={(id) => set("modelId", id)}>
          {PROVIDERS.map((p) => (
            <optgroup key={p} label={PROVIDER_NAMES[p]}>
              {MODELS.filter((m) => m.provider === p).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {pricePerMillion(m.prices.input)} / {pricePerMillion(m.prices.output)}
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>

        <CardChoice
          estimated={isEstimate("task")}
          title="What does it do?"
          hint="This decides which models are good enough for the job."
          name={`task-${line.id}`}
          value={line.task}
          options={TASK_CHOICES}
          onChange={(task) => onChange(withTask(line, task as TaskType))}
        />

        <NumberField
          estimated={isEstimate("requestsPerMonth")}
          title="About how many requests a month?"
          hint="A rough number is fine. You can type 250k or 1.5m."
          value={line.requestsPerMonth}
          min={1}
          max={LIMITS.requestsPerMonth}
          onChange={(n) => set("requestsPerMonth", n)}
          presets={REQUEST_PRESETS}
          suffix="requests / month"
        />

        <CardChoice estimated={isEstimate("quality")} title="How good must the answers be?" name={`quality-${line.id}`} value={line.quality} options={QUALITY_CHOICES} onChange={(q) => set("quality", q)} />

        <details className="group rounded-2xl border border-line bg-mist/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-[15px] font-semibold text-ink">
                Fine-tune (optional)
                {tuningEstimated && <EstimateBadge />}
              </span>
              <span className="mt-0.5 block font-mono text-[12px] text-faint">{tuning}</span>
            </span>
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong bg-card text-[18px] leading-none text-ink transition group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="space-y-7 border-t border-line px-5 py-6">
            <p className="text-[13px] leading-relaxed text-muted">
              We filled these in with typical values for this kind of work. Change them if you know your real numbers. A token is about ¾ of a word.
            </p>
            <div className="grid gap-6 sm:grid-cols-2">
              <NumberField estimated={isEstimate("inputTokens")} title="Tokens sent per request" hint="Your prompt, system prompt included." value={line.inputTokens} min={1} max={LIMITS.inputTokens} onChange={(n) => set("inputTokens", n)} />
              <NumberField estimated={isEstimate("outputTokens")} title="Tokens returned per request" hint="The length of the answer." value={line.outputTokens} min={1} max={LIMITS.outputTokens} onChange={(n) => set("outputTokens", n)} />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <ShareSlider estimated={isEstimate("prefixShare")} title="Same start on every prompt" hint="System prompt, instructions, examples. This part can be cached." value={line.prefixShare} onChange={(s) => set("prefixShare", s)} />
              <ShareSlider estimated={isEstimate("waitShare")} title="Can wait up to 24 hours" hint="Nightly jobs and reports. These can run at batch prices." value={line.waitShare} onChange={(s) => set("waitShare", s)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <SwitchField
                title="We already cache this prompt"
                hint="Today's bill then includes your cache discount, and no caching saving is counted."
                checked={line.alreadyCaching}
                onChange={(on) => set("alreadyCaching", on)}
              />
              <SwitchField
                title="Send easy requests to a cheaper model"
                hint={`We assume ${percent(ROUTING_EASY_SHARE)} are easy (RouteLLM study).`}
                checked={line.allowRouting}
                onChange={(on) => set("allowRouting", on)}
              />
              <SwitchField title="Stay with my current provider" hint={`Only suggest ${provider} models.`} checked={line.keepProvider} onChange={(on) => set("keepProvider", on)} />
            </div>
          </div>
        </details>
      </div>
    </fieldset>
  );
}
