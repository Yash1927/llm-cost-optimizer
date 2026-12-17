// Saving a report and capturing a lead, as plain functions the API routes call and the tests can run.
// Every step that can fail returns a clear message; nothing personal is ever written to the report itself.

import type { Sql } from "../db/client";
import type { ReportEmail } from "../email/resend";
import { analyzeWorkload } from "../engine/analyze";
import type { CounterStore } from "../guards/store";
import { checkRateLimit, hashIp, LEAD_LIMITS } from "../guards/limits";
import { findReport, saveReport } from "../reports/store";
import { reportPath } from "../site";
import { workloadSchema } from "../workload/schema";
import { leadSchema } from "./schema";

export const REPORT_LIMITS = { perTenMinutes: 10, perDay: 60 } as const;

export interface ServiceDeps {
  sql: Sql | null;
  store: CounterStore;
  ipSalt: string;
  siteUrl: string;
  /** Today's date (YYYY-MM-DD), the day new reports are priced for. */
  today: string;
  sendEmail: (email: ReportEmail) => Promise<boolean>;
}

export type ServiceOutcome<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

const SAVING_OFF = "Saving reports is not set up on this copy of the site yet. Your results above are still correct.";

const UNAVAILABLE = "Saving is not available right now. Your results above are still correct; try again in a minute.";

/** Database or network trouble becomes a clear 503 instead of a crash. */
async function guarded<T>(work: () => Promise<ServiceOutcome<T>>): Promise<ServiceOutcome<T>> {
  try {
    return await work();
  } catch (error) {
    console.error("reports/leads: database unavailable", error);
    return { ok: false, status: 503, message: UNAVAILABLE };
  }
}

export async function createReport(body: unknown, ip: string, deps: ServiceDeps): Promise<ServiceOutcome<{ id: string; url: string }>> {
  const parsed = workloadSchema.safeParse((body as { lines?: unknown } | null)?.lines);
  if (!parsed.success) return { ok: false, status: 400, message: "That workload is not valid. Check the cards and try again." };
  if (!deps.sql) return { ok: false, status: 503, message: SAVING_OFF };

  const sql = deps.sql;
  return guarded(async () => {
    const limit = await checkRateLimit(deps.store, "report", hashIp(ip, deps.ipSalt), REPORT_LIMITS);
    if (!limit.allowed) return { ok: false, status: 429, message: "You have saved a lot of reports in a short time. Try again in a few minutes." };
    const id = await saveReport(sql, parsed.data, deps.today);
    return { ok: true, data: { id, url: `${deps.siteUrl}${reportPath(id)}` } };
  });
}

export async function submitLead(body: unknown, ip: string, deps: ServiceDeps): Promise<ServiceOutcome<{ emailed: boolean }>> {
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) return { ok: false, status: 400, message: "Please enter a valid email address." };
  const lead = parsed.data;

  // A bot filled in the hidden field: answer as if it worked, store nothing.
  if (lead.website) return { ok: true, data: { emailed: false } };
  if (!deps.sql) return { ok: false, status: 503, message: SAVING_OFF };

  const sql = deps.sql;
  return guarded(async () => {
    const ipHash = hashIp(ip, deps.ipSalt);
    const limit = await checkRateLimit(deps.store, "lead", ipHash, LEAD_LIMITS);
    if (!limit.allowed) return { ok: false, status: 429, message: "Too many requests from your network. Try again in a few minutes." };

    const report = await findReport(sql, lead.reportId);
    if (!report) return { ok: false, status: 404, message: "We could not find that report. Save it again and retry." };

    await sql`
      insert into leads (report_id, email, company, role, spend_band, intent, wants_call, ip_hash)
      values (${report.id}, ${lead.email}, ${lead.company ?? null}, ${lead.role ?? null}, ${lead.spendBand ?? null},
              ${lead.intent}, ${lead.wantsCall}, ${ipHash})`;

    const result = analyzeWorkload(report.lines, report.pricesAsOf);
    const emailed = await deps.sendEmail({
      to: lead.email,
      reportUrl: `${deps.siteUrl}${reportPath(report.id)}`,
      annualSaving: result.annualSaving,
      currentMonthly: result.totals.current,
      optimisedMonthly: result.totals.afterWait,
      wantsCall: lead.wantsCall,
      intent: lead.intent,
    });
    return { ok: true, data: { emailed } };
  });
}
