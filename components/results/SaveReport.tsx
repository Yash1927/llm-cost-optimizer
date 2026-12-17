"use client";

// Save and share, shown after the results (never before, as the brief asks). One click makes a public
// link to share; the email form sends the report, and big savings get an opt-in call with Meterline.
// Low savings get a price-drop alert instead. If the backend is not set up, the message says so.

import { useState } from "react";
import { button, linkDark } from "@/components/ui/styles";
import type { WorkloadLine, WorkloadResult } from "@/lib/engine/types";
import { usd } from "@/lib/format";
import { SPEND_BANDS } from "@/lib/leads/schema";

type Saved = { id: string; url: string; forLines: string };
type Status = { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string } | { kind: "sent"; emailed: boolean };

const field =
  "h-12 w-full rounded-xl border border-night-line bg-night px-4 text-[15px] text-snow outline-none transition placeholder:text-ash-dim focus-visible:border-lime/60 focus-visible:ring-4 focus-visible:ring-lime/15";

async function post<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    const data = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
    if (!response.ok || !data) return { ok: false, message: data?.message ?? "Something went wrong. Please try again." };
    return { ok: true, data };
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again." };
  }
}

export function SaveReport({ lines, result }: { lines: WorkloadLine[]; result: WorkloadResult }) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [shareStatus, setShareStatus] = useState<Status>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const [leadStatus, setLeadStatus] = useState<Status>({ kind: "idle" });
  const linesKey = JSON.stringify(lines);
  // A link made before the cards changed would show old numbers, so it only counts for the same workload.
  const current = saved?.forLines === linesKey ? saved : null;
  const alertOnly = result.verdict === "low";

  async function ensureSaved(): Promise<Saved | null> {
    if (current) return current;
    const outcome = await post<{ id: string; url: string }>("/api/reports", { lines });
    if (!outcome.ok) {
      setShareStatus({ kind: "error", message: outcome.message });
      return null;
    }
    const next = { ...outcome.data, forLines: linesKey };
    setSaved(next);
    return next;
  }

  async function share() {
    setShareStatus({ kind: "busy" });
    const report = await ensureSaved();
    if (report) setShareStatus({ kind: "idle" });
  }

  async function submitLead(form: FormData) {
    setLeadStatus({ kind: "busy" });
    const report = await ensureSaved();
    if (!report) {
      setLeadStatus({ kind: "error", message: "We could not save the report, so we could not send it. Try again in a moment." });
      return;
    }
    const outcome = await post<{ emailed: boolean }>("/api/leads", {
      reportId: report.id,
      email: String(form.get("email") ?? ""),
      company: String(form.get("company") ?? ""),
      role: String(form.get("role") ?? ""),
      spendBand: form.get("spendBand") ? String(form.get("spendBand")) : undefined,
      wantsCall: form.get("wantsCall") === "on",
      intent: alertOnly ? "price_alert" : "report",
      website: String(form.get("website") ?? ""),
    });
    setLeadStatus(outcome.ok ? { kind: "sent", emailed: outcome.data.emailed } : { kind: "error", message: outcome.message });
  }

  const shareText = `Our LLM bill could drop by ${usd(result.annualSaving)} a year. Checked with TokenTrim:`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-3xl border border-night-line bg-night-2 p-6 sm:p-8">
        <p className="eyebrow text-lime">Share</p>
        <h3 className="mt-2 font-display text-[26px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">Get a link to this report</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-ash">Anyone with the link sees the models, volumes and savings. Never your email or company.</p>

        {current ? (
          <div className="mt-5 space-y-3">
            <div className="flex gap-2">
              <input readOnly value={current.url} aria-label="Share link" className={`${field} font-mono text-[13px]`} onFocus={(e) => e.currentTarget.select()} />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(current.url).then(() => setCopied(true));
                }}
                className={`${button.lime} shrink-0 px-5`}
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="flex flex-wrap gap-4 text-[14px] text-ash">
              <a className={linkDark} target="_blank" rel="noopener noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(current.url)}`}>
                Post on X
              </a>
              <a className={linkDark} target="_blank" rel="noopener noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(current.url)}`}>
                Share on LinkedIn
              </a>
              <a className={linkDark} href={current.url}>
                Open the report
              </a>
            </p>
          </div>
        ) : (
          <button type="button" onClick={() => void share()} disabled={shareStatus.kind === "busy"} className={`${button.lime} mt-5 disabled:opacity-50`}>
            {shareStatus.kind === "busy" ? "Making your link…" : "Create share link"}
          </button>
        )}
        {shareStatus.kind === "error" && <p className="mt-3 text-[14px] text-ash" role="alert">{shareStatus.message}</p>}
      </div>

      <div className="rounded-3xl border border-night-line bg-night-2 p-6 sm:p-8">
        <p className="eyebrow text-lime">{alertOnly ? "Price alerts" : "Keep it"}</p>
        <h3 className="mt-2 font-display text-[26px] leading-tight font-extrabold tracking-[-0.02em] font-stretch-condensed">
          {alertOnly ? "Tell me when prices drop for my stack" : "Email me this report"}
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-ash">
          {alertOnly ? "We will re-check your workload when a provider changes prices and email you if your numbers move." : "One email with your report link. No newsletter."}
        </p>

        {leadStatus.kind === "sent" ? (
          <p className="mt-5 rounded-2xl bg-lime/10 px-4 py-3 text-[15px] text-snow" role="status">
            {leadStatus.emailed ? "Done. Check your inbox for the report link." : "Saved. The email could not be sent right now, but your share link works."}
          </p>
        ) : (
          <form
            className="mt-5 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submitLead(new FormData(event.currentTarget));
            }}
          >
            <label className="sr-only" htmlFor="lead-email">
              Work email
            </label>
            <input id="lead-email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={field} />
            <details className="group">
              <summary className="cursor-pointer list-none text-[14px] text-ash-dim transition hover:text-snow [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">+ Add company details (optional)</span>
                <span className="hidden group-open:inline">− Company details (optional)</span>
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="sr-only" htmlFor="lead-company">
                  Company
                </label>
                <input id="lead-company" name="company" maxLength={80} autoComplete="organization" placeholder="Company" className={field} />
                <label className="sr-only" htmlFor="lead-role">
                  Role
                </label>
                <input id="lead-role" name="role" maxLength={60} autoComplete="organization-title" placeholder="Role" className={field} />
                <label className="sr-only" htmlFor="lead-spend">
                  Monthly LLM spend
                </label>
                <select id="lead-spend" name="spendBand" defaultValue="" className={`${field} cursor-pointer sm:col-span-2`}>
                  <option value="">Monthly LLM spend (optional)</option>
                  {SPEND_BANDS.map((band) => (
                    <option key={band.value} value={band.value}>
                      {band.label}
                    </option>
                  ))}
                </select>
              </div>
            </details>
            {!alertOnly && (
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl px-4 py-3 ${result.verdict === "high" ? "border border-lime/40 bg-lime/[0.06]" : "border border-night-line"}`}>
                <input type="checkbox" name="wantsCall" className="mt-1 size-4 shrink-0 accent-lime" />
                <span className="text-[14px] leading-snug text-snow">
                  I&apos;d like a free call with Meterline about these savings
                  {result.verdict === "high" && <span className="block text-[13px] text-ash">Worth it at {usd(result.monthlySaving)} a month.</span>}
                </span>
              </label>
            )}
            {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            <button type="submit" disabled={leadStatus.kind === "busy"} className={`${button.lime} w-full disabled:opacity-50`}>
              {leadStatus.kind === "busy" ? "Sending…" : alertOnly ? "Alert me" : "Email me the report"}
            </button>
            {leadStatus.kind === "error" && (
              <p className="text-[14px] text-ash" role="alert">
                {leadStatus.message}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
