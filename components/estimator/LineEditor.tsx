"use client";

// The form for one workload line. It only edits the line it is given; the parent owns the list.

import { useId } from "react";
import { Choice, NumberField, SelectField, ShareSlider, Toggle } from "@/components/ui/fields";
import { MODELS, PROVIDER_NAMES, getModel } from "@/lib/catalog/models";
import { QUALITY_REQUIREMENTS, REQUIREMENT_LABELS, TASK_LABELS, TASK_TYPES, type TaskType } from "@/lib/catalog/tasks";
import type { ProviderId } from "@/lib/catalog/types";
import { ROUTING_EASY_SHARE } from "@/lib/engine/constants";
import type { WorkloadLine } from "@/lib/engine/types";
import { percent, pricePerMillion } from "@/lib/format";
import { withTask } from "@/lib/workload/defaults";
import { LIMITS } from "@/lib/workload/schema";

const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))] as ProviderId[];
const QUALITY_OPTIONS = QUALITY_REQUIREMENTS.map((value) => ({ value, label: REQUIREMENT_LABELS[value] }));

interface LineEditorProps {
  line: WorkloadLine;
  index: number;
  canRemove: boolean;
  onChange: (line: WorkloadLine) => void;
  onRemove: () => void;
}

export function LineEditor({ line, index, canRemove, onChange, onRemove }: LineEditorProps) {
  const nameId = useId();
  const set = <K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) => onChange({ ...line, [key]: value });
  const fallbackName = `Workload ${index + 1}`;
  const provider = PROVIDER_NAMES[getModel(line.modelId).provider];

  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-7">
      <legend className="sr-only">{line.label?.trim() || fallbackName}</legend>

      <div className="flex items-center gap-4">
        <label htmlFor={nameId} className="sr-only">
          Name of this workload
        </label>
        <input
          id={nameId}
          value={line.label ?? ""}
          maxLength={LIMITS.labelLength}
          placeholder={`${fallbackName} (name it, e.g. Support chatbot)`}
          onChange={(event) => set("label", event.target.value)}
          className="min-w-0 flex-1 rounded-md bg-transparent py-1 text-lg font-semibold text-ink outline-none placeholder:font-normal placeholder:text-faint focus-visible:ring-2 focus-visible:ring-ink/15"
        />
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 rounded-md px-2 py-1 text-sm text-muted transition-colors hover:bg-stone-100 hover:text-danger focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:outline-none"
          >
            Remove
          </button>
        )}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <SelectField label="Model you use today" value={line.modelId} onChange={(id) => set("modelId", id)}>
          {PROVIDERS.map((p) => (
            <optgroup key={p} label={PROVIDER_NAMES[p]}>
              {MODELS.filter((m) => m.provider === p).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {pricePerMillion(m.prices.input)} in / {pricePerMillion(m.prices.output)} out
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>
        <SelectField label="What it does" value={line.task} onChange={(task) => onChange(withTask(line, task as TaskType))}>
          {TASK_TYPES.map((task) => (
            <option key={task} value={task}>
              {TASK_LABELS[task]}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        <NumberField
          label="Requests a month"
          value={line.requestsPerMonth}
          min={1}
          max={LIMITS.requestsPerMonth}
          onChange={(n) => set("requestsPerMonth", n)}
          hint="You can type 250k or 1.5m."
        />
        <NumberField
          label="Input tokens per request"
          value={line.inputTokens}
          min={1}
          max={LIMITS.inputTokens}
          onChange={(n) => set("inputTokens", n)}
          hint="Average, system prompt included."
        />
        <NumberField
          label="Output tokens per request"
          value={line.outputTokens}
          min={1}
          max={LIMITS.outputTokens}
          onChange={(n) => set("outputTokens", n)}
          hint="Average length of the answer."
        />
      </div>

      <div className="mt-6">
        <Choice
          legend="Quality you need"
          name={`quality-${line.id}`}
          value={line.quality}
          options={QUALITY_OPTIONS}
          onChange={(quality) => set("quality", quality)}
        />
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <ShareSlider
          label="Same start on every prompt"
          value={line.prefixShare}
          onChange={(share) => set("prefixShare", share)}
          hint="The part that never changes: system prompt, instructions, examples. Providers can cache it."
        />
        <ShareSlider
          label="Can wait up to 24 hours"
          value={line.waitShare}
          onChange={(share) => set("waitShare", share)}
          hint="Requests nobody is waiting on, like nightly jobs. They can use batch or off-peak prices."
        />
      </div>

      <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <Toggle
          label="Send easy requests to a small model"
          hint={`We assume ${percent(ROUTING_EASY_SHARE)} of requests are easy, based on the RouteLLM study.`}
          checked={line.allowRouting}
          onChange={(on) => set("allowRouting", on)}
        />
        <Toggle
          label="Stay with my current provider"
          hint={`Only suggest ${provider} models.`}
          checked={line.keepProvider}
          onChange={(on) => set("keepProvider", on)}
        />
      </div>
    </fieldset>
  );
}
