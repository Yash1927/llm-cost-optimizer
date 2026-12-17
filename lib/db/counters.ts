// Postgres-backed counters for rate limits and the spend cap. One atomic upsert per call, so limits
// hold across every serverless instance. A window that has expired starts again from zero.

import type { CounterStore } from "../guards/store";
import type { Sql } from "./client";

export class PostgresCounterStore implements CounterStore {
  constructor(private sql: Sql) {}

  async add(key: string, by: number, ttlSeconds: number): Promise<number> {
    const rows = await this.sql`
      insert into counters (key, value, expires_at)
      values (${key}, ${by}, now() + make_interval(secs => ${ttlSeconds}))
      on conflict (key) do update set
        value = case when counters.expires_at < now() then excluded.value else counters.value + excluded.value end,
        expires_at = case when counters.expires_at < now() then excluded.expires_at else counters.expires_at end
      returning value`;
    // Sweep old windows now and then so the table stays small.
    if (Math.random() < 0.01) await this.sql`delete from counters where expires_at < now() - interval '1 day'`;
    return Number(rows[0].value);
  }
}
