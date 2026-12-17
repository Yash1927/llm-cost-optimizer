"use client";

// "Describe it in your own words": sends the text to /api/intake and hands the checked lines to the form
// for review. Nothing is calculated here. If the AI fails for any reason, the message says so and the
// cards below keep working as normal.

import { useId, useState } from "react";
import { button } from "@/components/ui/styles";
import { EXAMPLE_DESCRIPTIONS, MAX_DESCRIPTION_CHARS, MIN_DESCRIPTION_CHARS } from "@/lib/intake/constants";
import { INFERABLE_FIELDS, type IntakeResult } from "@/lib/intake/schema";
import { workloadSchema } from "@/lib/workload/schema";
import { z } from "zod";

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "done"; count: number } | { kind: "error"; message: string };

const CLIENT_TIMEOUT_MS = 15_000;
const GENERIC_ERROR = "Something went wrong with the AI helper. Fill in the cards below instead; it takes about a minute.";

/** The browser checks the server's answer again before it touches the form. */
const responseSchema = z.object({
  lines: workloadSchema,
  inferred: z.record(z.string(), z.array(z.enum(INFERABLE_FIELDS))),
});

export function IntakeBox({ onExtracted }: { onExtracted: (result: IntakeResult) => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const length = text.trim().length;
  const ready = length >= MIN_DESCRIPTION_CHARS && length <= MAX_DESCRIPTION_CHARS && status.kind !== "loading";

  async function submit() {
    setStatus({ kind: "loading" });
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = (body as { message?: unknown } | null)?.message;
        setStatus({ kind: "error", message: typeof message === "string" ? message : GENERIC_ERROR });
        return;
      }
      const parsed = responseSchema.safeParse(body);
      if (!parsed.success) {
        setStatus({ kind: "error", message: "The AI's answer did not pass our checks, so we did not use it. Fill in the cards below instead." });
        return;
      }
      onExtracted(parsed.data);
      setStatus({ kind: "done", count: parsed.data.lines.length });
    } catch {
      setStatus({ kind: "error", message: GENERIC_ERROR });
    }
  }

  return (
    <div className="glow relative mt-8 overflow-hidden rounded-3xl bg-night p-6 text-snow sm:p-8">
      <p className="eyebrow text-lime">Fastest way · AI helper</p>
      <h3 className="mt-2 font-display text-[30px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">Describe it in your own words</h3>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ash">
        We fill in the cards below for you. You check them, and nothing is calculated until you press Show my savings. Your description is sent to
        our AI provider only to fill in the cards.
      </p>

      <form
        className="mt-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) void submit();
        }}
      >
        <label htmlFor={id} className="sr-only">
          Describe how you use LLMs
        </label>
        <textarea
          id={id}
          rows={4}
          value={text}
          maxLength={MAX_DESCRIPTION_CHARS}
          onChange={(event) => setText(event.target.value)}
          placeholder={`For example: ${EXAMPLE_DESCRIPTIONS[0]}`}
          className="w-full resize-y rounded-2xl border border-night-line bg-night-2 px-4 py-3.5 text-[15px] leading-relaxed text-snow outline-none transition placeholder:text-ash-dim focus-visible:border-lime/60 focus-visible:ring-4 focus-visible:ring-lime/15"
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-ash-dim">Try:</span>
          {["Support bot + tagging", "Coding agent", "Call summaries"].map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setText(EXAMPLE_DESCRIPTIONS[i])}
              className="rounded-full border border-night-line px-3 py-1 text-[13px] text-ash transition hover:border-lime/50 hover:text-snow"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-mono text-[12px] text-ash-dim">
            {length.toLocaleString("en-US")} / {MAX_DESCRIPTION_CHARS.toLocaleString("en-US")}
          </span>
          <button type="submit" disabled={!ready} className={`${button.lime} disabled:cursor-not-allowed disabled:opacity-40`}>
            {status.kind === "loading" ? "Reading your description…" : "Fill in the cards"} <span aria-hidden>→</span>
          </button>
        </div>
      </form>

      <div aria-live="polite" className="empty:hidden">
        {status.kind === "done" && (
          <p className="mt-5 rounded-2xl bg-lime/10 px-4 py-3 text-[14px] text-snow">
            Filled in {status.count} {status.count === 1 ? "card" : "cards"}. Check the values marked <span className="font-semibold text-lime">AI estimate</span>,
            then press Show my savings.
          </p>
        )}
        {status.kind === "error" && <p className="mt-5 rounded-2xl border border-night-line bg-night-2 px-4 py-3 text-[14px] text-ash">{status.message}</p>}
      </div>
    </div>
  );
}
