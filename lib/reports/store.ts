// Saving and reading reports. The server recalculates every number from the workload itself (it never
// trusts totals sent by the browser) and stores the price date, so a shared report always shows the
// same result it showed when it was saved.

import { randomBytes } from "node:crypto";
import type { Sql } from "../db/client";
import { analyzeWorkload } from "../engine/analyze";
import type { WorkloadLine } from "../engine/types";
import { workloadSchema } from "../workload/schema";
import { REPORT_ID_PATTERN } from "./id";

export interface SavedReport {
  id: string;
  lines: WorkloadLine[];
  pricesAsOf: string;
  createdAt: string;
}

const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 10 characters from a 56-letter alphabet without look-alikes: about 3 × 10^17 ids, not guessable. */
export function newReportId(): string {
  return Array.from(randomBytes(10), (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join("");
}

export async function saveReport(sql: Sql, lines: WorkloadLine[], pricesAsOf: string): Promise<string> {
  const result = analyzeWorkload(lines, pricesAsOf);
  const id = newReportId();
  await sql`
    insert into reports (id, workload, prices_as_of, current_monthly, optimised_monthly, annual_saving, verdict)
    values (${id}, ${JSON.stringify(lines)}::jsonb, ${pricesAsOf}, ${result.totals.current.toFixed(2)},
            ${result.totals.afterWait.toFixed(2)}, ${result.annualSaving.toFixed(2)}, ${result.verdict})`;
  return id;
}

export async function findReport(sql: Sql, id: string): Promise<SavedReport | null> {
  if (!REPORT_ID_PATTERN.test(id)) return null;
  const rows = await sql`select id, workload, prices_as_of::text as prices_as_of, created_at from reports where id = ${id}`;
  const row = rows[0];
  if (!row) return null;
  // Rows are ours, but re-check them anyway: a report that no longer fits the schema is treated as missing.
  const lines = workloadSchema.safeParse(row.workload);
  if (!lines.success) return null;
  return { id: row.id as string, lines: lines.data, pricesAsOf: row.prices_as_of as string, createdAt: new Date(row.created_at as string).toISOString() };
}

export async function reportExists(sql: Sql, id: string): Promise<boolean> {
  if (!REPORT_ID_PATTERN.test(id)) return false;
  const rows = await sql`select 1 from reports where id = ${id}`;
  return rows.length > 0;
}
