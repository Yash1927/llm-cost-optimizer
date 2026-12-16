"use client";

// Form controls for the light form surface. Each question has a plain-English title, an optional
// one-line hint, a real <label> or <legend>, and full keyboard support.

import { useId, useState, type ReactNode } from "react";
import { parseAmount, percent, whole } from "@/lib/format";

const control =
  "h-12 w-full rounded-xl border border-line-strong bg-card px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-faint hover:border-muted focus-visible:border-night focus-visible:ring-4 focus-visible:ring-night/10 aria-invalid:border-danger";

const titleClass = "block text-[15px] font-semibold text-ink";
const hintClass = "mt-0.5 block text-[13px] leading-snug text-faint";

interface QuestionTitleProps {
  htmlFor?: string;
  title: string;
  hint?: string;
  as?: "label" | "legend";
  /** The value was filled in by the AI helper and not confirmed yet. */
  estimated?: boolean;
}

/** Marks a value the AI helper guessed, so people know to check it. */
export function EstimateBadge() {
  return <span className="ml-2 inline-block rounded-full bg-lime-soft px-2 py-0.5 align-[2px] text-[11px] font-semibold text-lime-deep ring-1 ring-lime-deep/20">AI estimate</span>;
}

function QuestionTitle({ htmlFor, title, hint, as = "label", estimated }: QuestionTitleProps) {
  const Tag = as;
  return (
    <Tag htmlFor={as === "label" ? htmlFor : undefined} className="mb-3 block">
      <span className={titleClass}>
        {title}
        {estimated && <EstimateBadge />}
      </span>
      {hint && <span className={hintClass}>{hint}</span>}
    </Tag>
  );
}

interface SelectFieldProps {
  estimated?: boolean;
  title: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function SelectField({ title, hint, value, onChange, children, estimated }: SelectFieldProps) {
  const id = useId();
  return (
    <div>
      <QuestionTitle htmlFor={id} title={title} hint={hint} estimated={estimated} />
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={`${control} cursor-pointer`}>
        {children}
      </select>
    </div>
  );
}

interface NumberFieldProps {
  estimated?: boolean;
  title: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Quick-pick values shown as small buttons under the box. */
  presets?: readonly { value: number; label: string }[];
  suffix?: string;
}

/**
 * Accepts "250k", "1.5m" or "1,000,000". Only valid numbers reach the workload; leaving the box
 * puts back the last valid one.
 */
export function NumberField({ title, hint, value, min, max, onChange, presets, suffix, estimated }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? value : parseAmount(draft);
  const invalid = parsed === null || parsed < min || parsed > max;

  return (
    <div>
      <QuestionTitle htmlFor={id} title={title} hint={hint} estimated={estimated} />
      <div className="relative">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          className={`${control} font-mono tabular-nums ${suffix ? "pr-28" : ""}`}
          value={draft ?? whole(value)}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            setDraft(event.target.value);
            const next = parseAmount(event.target.value);
            if (next !== null && next >= min && next <= max) onChange(next);
          }}
          onBlur={() => setDraft(null)}
        />
        {suffix && <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[13px] text-faint">{suffix}</span>}
      </div>
      {invalid && (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-danger">
          Enter a number from {whole(min)} to {whole(max)}.
        </p>
      )}
      {presets && (
        <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={`Quick picks for ${title.toLowerCase()}`}>
          {presets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              aria-pressed={value === preset.value}
              onClick={() => {
                setDraft(null);
                onChange(preset.value);
              }}
              className="rounded-full border border-line-strong bg-card px-3.5 py-1.5 font-mono text-[12px] text-muted transition hover:border-night hover:text-ink aria-pressed:border-night aria-pressed:bg-night aria-pressed:text-snow"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface CardChoiceProps<T extends string> {
  estimated?: boolean;
  title: string;
  hint?: string;
  name: string;
  value: T;
  options: readonly { value: T; label: string; description: string }[];
  onChange: (value: T) => void;
  columns?: 2 | 3;
}

/** A set of selectable cards built on real radio buttons (arrow keys move between them). */
export function CardChoice<T extends string>({ title, hint, name, value, options, onChange, columns = 3, estimated }: CardChoiceProps<T>) {
  return (
    <fieldset>
      <QuestionTitle as="legend" title={title} hint={hint} estimated={estimated} />
      <div className={`grid gap-2.5 ${columns === 3 ? "sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="group relative cursor-pointer rounded-xl border border-line-strong bg-card px-4 py-3.5 transition hover:border-muted has-checked:border-night has-checked:bg-night has-focus-visible:ring-4 has-focus-visible:ring-night/15"
          >
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
            <span className="flex items-center justify-between gap-3">
              <span className="text-[15px] font-semibold text-ink group-has-checked:text-snow">{option.label}</span>
              <span
                aria-hidden
                className="size-4 shrink-0 rounded-full border border-line-strong transition group-has-checked:border-[5px] group-has-checked:border-lime"
              />
            </span>
            <span className="mt-1 block text-[13px] leading-snug text-faint group-has-checked:text-ash">{option.description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ShareSliderProps {
  estimated?: boolean;
  title: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
}

export function ShareSlider({ title, hint, value, onChange, estimated }: ShareSliderProps) {
  const id = useId();
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <QuestionTitle htmlFor={id} title={title} hint={hint} estimated={estimated} />
        <output htmlFor={id} className="rounded-lg bg-night px-2.5 py-1 font-mono text-[13px] font-medium tabular-nums text-lime">
          {percent(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        className="h-6 w-full cursor-pointer accent-night"
      />
    </div>
  );
}

interface SwitchFieldProps {
  title: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** An on/off switch (a styled checkbox with role="switch"). */
export function SwitchField({ title, hint, checked, onChange }: SwitchFieldProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-card px-4 py-3.5 transition hover:border-line-strong">
      <span>
        <span className={titleClass}>{title}</span>
        <span className={hintClass}>{hint}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
        <span aria-hidden className="h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-night peer-focus-visible:ring-4 peer-focus-visible:ring-night/15" />
        <span aria-hidden className="absolute top-1 left-1 size-4 rounded-full bg-card shadow transition peer-checked:translate-x-5 peer-checked:bg-lime" />
      </span>
    </label>
  );
}
