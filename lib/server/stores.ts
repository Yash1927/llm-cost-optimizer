// Picks the counter store for rate limits and the spend cap: Postgres when a database is configured
// (production, so limits hold across every serverless instance), otherwise one shared in-memory store
// (local development without a database).

import { getSql } from "../db/client";
import { PostgresCounterStore } from "../db/counters";
import { MemoryCounterStore, type CounterStore } from "../guards/store";

let memory: MemoryCounterStore | null = null;

export function getCounterStore(): CounterStore {
  const sql = getSql();
  if (sql) return new PostgresCounterStore(sql);
  memory ??= new MemoryCounterStore();
  return memory;
}

/** Salt for hashing IPs, so raw IPs are never stored. Set IP_HASH_SALT in production. */
export function ipSalt(): string {
  return process.env.IP_HASH_SALT ?? "local-development-salt";
}
