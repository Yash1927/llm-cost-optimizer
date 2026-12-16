// Picks the counter store for rate limits and the spend cap. One shared in-memory store is used until a
// database is configured (local development); see lib/db for the Postgres version used in production.

import { MemoryCounterStore, type CounterStore } from "../guards/store";

let memory: MemoryCounterStore | null = null;

export function getCounterStore(): CounterStore {
  memory ??= new MemoryCounterStore();
  return memory;
}

/** Salt for hashing IPs, so raw IPs are never stored. Set IP_HASH_SALT in production. */
export function ipSalt(): string {
  return process.env.IP_HASH_SALT ?? "local-development-salt";
}
