"use client";

// Small, accessible form fields used by the workload form. Each one has a real <label>,
// shows its hint or error under it, and is fully usable from the keyboard.

import { useId, useState, type ReactNode } from "react";
import { parseAmount, percent, whole } from "@/lib/format";

export const inputClass =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-[15px] text-ink shadow-xs outline-none transition-colors placeholder:text-faint hover:border-faint focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/15 aria-invalid:border-danger";

const labelClass = "mb-1.5 block text-sm font-medium text-ink";
const hintClass = "mt-1.5 text-xs leading-relaxed text-faint";

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  hint?: string;
}

/**
 * A number box that accepts "250k", "1.5m" or "1,000,000". Only valid numbers reach the workload,
 * so the results never see a half-typed value; leaving the box restores the last valid one.
 */
export function NumberField({ label, value, min, max, onChange, hint }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const parsed = draft === null ? value : parseAmount(draft);
  const invalid = parsed === null || parsed < min || parsed > max;
  const message = invalid ? `Enter a number from ${whole(min)} to ${whole(max)}.` : hint;

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        className={`${inputClass} tabular-nums`}
        value={draft ?? whole(value)}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? `${id}-note` : undefined}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => {
          setDraft(event.target.value);
          const next = parseAmount(event.target.value);
          if (next !== null && next >= min && next <= max) onChange(next);
        }}
        onBlur={() => setDraft(null)}
      />
      {message && (
        <p id={`${id}-note`} className={invalid ? "mt-1.5 text-xs text-danger" : hintClass}>
          {message}
        </p>
      )}
    </div>
  );
}

interface ShareSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint: string;
}

/** A 0–100% slider in steps of 5, with the value shown next to the label. */
export function ShareSlider({ label, value, onChange, hint }: ShareSliderProps) {
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
        </label>
        <output htmlFor={id} className="text-sm font-semibold tabular-nums text-ink">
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
        aria-describedby={`${id}-hint`}
        className="h-6 w-full cursor-pointer accent-save-strong"
      />
      <p id={`${id}-hint`} className={hintClass}>
        {hint}
      </p>
    </div>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** A segmented control built on real radio buttons, so arrow keys and screen readers just work. */
export function Choice<T extends string>({ legend, name, value, options, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className="grid gap-1 rounded-xl bg-stone-100 p-1 sm:grid-cols-3">
        {options.map((option) => (
          <label
            key={option.value}
            className="cursor-pointer rounded-lg px-3 py-2 text-center text-sm text-muted transition-colors hover:text-ink has-checked:bg-surface has-checked:font-medium has-checked:text-ink has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ink/30"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ToggleProps {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, hint, checked, onChange }: ToggleProps) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-describedby={`${id}-hint`}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-save-strong"
      />
      <div>
        <label htmlFor={id} className="cursor-pointer text-sm font-medium text-ink">
          {label}
        </label>
        <p id={`${id}-hint`} className="mt-0.5 text-xs leading-relaxed text-faint">
          {hint}
        </p>
      </div>
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function SelectField({ label, value, onChange, children }: SelectFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClass} cursor-pointer`}>
        {children}
      </select>
    </div>
  );
}
