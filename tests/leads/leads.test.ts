import { describe, expect, it } from "vitest";
import type { Sql } from "../../lib/db/client";
import { reportEmailContent, type ReportEmail } from "../../lib/email/resend";
import { MemoryCounterStore } from "../../lib/guards/store";
import { createReport, submitLead, type ServiceDeps } from "../../lib/leads/service";
import { REPORT_ID_PATTERN } from "../../lib/reports/id";
import { EXAMPLE_WORKLOAD } from "../../lib/workload/defaults";

/** A stand-in for the database: records every query and returns a saved report when asked for one. */
function fakeDatabase() {
  const queries: { text: string; values: unknown[] }[] = [];
  const reports = new Map<string, unknown[]>();
  const sql = (async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const text = strings.join("?");
    queries.push({ text, values });
    if (text.includes("insert into reports")) reports.set(values[0] as string, values);
    if (text.includes("from reports")) {
      const saved = reports.get(values[0] as string);
      return saved ? [{ id: saved[0], workload: JSON.parse(saved[1] as string), prices_as_of: saved[2], created_at: "2026-12-17T10:00:00Z" }] : [];
    }
    return [];
  }) as unknown as Sql;
  return { sql, queries };
}

function deps(sql: Sql | null, sent: ReportEmail[] = []): ServiceDeps {
  return {
    sql,
    store: new MemoryCounterStore(),
    ipSalt: "salt",
    siteUrl: "https://tokentrim.test",
    today: "2026-12-17",
    sendEmail: async (email) => {
      sent.push(email);
      return true;
    },
  };
}

describe("saving reports", () => {
  it("saves a valid workload and returns a public link with an unguessable id", async () => {
    const db = fakeDatabase();
    const outcome = await createReport({ lines: EXAMPLE_WORKLOAD }, "1.2.3.4", deps(db.sql));
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.data.id).toMatch(REPORT_ID_PATTERN);
    expect(outcome.data.url).toBe(`https://tokentrim.test/r/${outcome.data.id}`);
    expect(db.queries.some((q) => q.text.includes("insert into reports"))).toBe(true);
  });

  it("rejects an invalid workload and says so when the database is not set up", async () => {
    expect(await createReport({ lines: [] }, "1.2.3.4", deps(fakeDatabase().sql))).toMatchObject({ ok: false, status: 400 });
    expect(await createReport({ lines: EXAMPLE_WORKLOAD }, "1.2.3.4", deps(null))).toMatchObject({ ok: false, status: 503 });
  });
});

describe("when the database is unreachable", () => {
  it("answers with a clear 503 instead of crashing", async () => {
    const down = (async () => Promise.reject(new Error("fetch failed"))) as unknown as Sql;
    const outcome = await createReport({ lines: EXAMPLE_WORKLOAD }, "1.2.3.4", { ...deps(down), store: { add: async () => 1 } });
    expect(outcome).toMatchObject({ ok: false, status: 503 });
  });
});

describe("lead capture", () => {
  it("stores the lead, keeps it out of the public report and emails the report link", async () => {
    const db = fakeDatabase();
    const sent: ReportEmail[] = [];
    const saved = await createReport({ lines: EXAMPLE_WORKLOAD }, "1.2.3.4", deps(db.sql, sent));
    if (!saved.ok) throw new Error("report not saved");

    const outcome = await submitLead(
      { reportId: saved.data.id, email: "cto@example.com", company: "Acme", intent: "report", wantsCall: true },
      "1.2.3.4",
      deps(db.sql, sent),
    );
    expect(outcome).toMatchObject({ ok: true, data: { emailed: true } });

    const reportInsert = db.queries.find((q) => q.text.includes("insert into reports"))!;
    expect(JSON.stringify(reportInsert.values)).not.toContain("cto@example.com");
    expect(JSON.stringify(reportInsert.values)).not.toContain("Acme");
    expect(db.queries.some((q) => q.text.includes("insert into leads"))).toBe(true);
    expect(sent[0]).toMatchObject({ to: "cto@example.com", reportUrl: saved.data.url, wantsCall: true });
    expect(reportEmailContent(sent[0]).html).toContain(saved.data.url);
  });

  it("rejects a bad email, and quietly drops bots that fill in the hidden field", async () => {
    const db = fakeDatabase();
    expect(await submitLead({ reportId: "abcdefghij", email: "not-an-email", intent: "report" }, "1.2.3.4", deps(db.sql))).toMatchObject({ status: 400 });
    expect(await submitLead({ reportId: "abcdefghij", email: "bot@spam.test", intent: "report", website: "http://spam" }, "1.2.3.4", deps(db.sql))).toMatchObject({ ok: true });
    expect(db.queries).toHaveLength(0);
  });
});
