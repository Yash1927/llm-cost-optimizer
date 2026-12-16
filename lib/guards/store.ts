// A tiny counter store behind the rate limits and the daily spend cap.
// In production it is Postgres (lib/db/counters.ts), so limits hold across serverless instances.
// The in-memory version is for local development and tests.

export interface CounterStore {
  /** Add `by` to the counter at `key` (creating it if needed) and return the new total. */
  add(key: string, by: number, ttlSeconds: number): Promise<number>;
}

export class MemoryCounterStore implements CounterStore {
  private counters = new Map<string, { value: number; expiresAt: number }>();

  constructor(private now: () => number = Date.now) {}

  async add(key: string, by: number, ttlSeconds: number): Promise<number> {
    const now = this.now();
    const current = this.counters.get(key);
    const live = current && current.expiresAt > now ? current : { value: 0, expiresAt: now + ttlSeconds * 1000 };
    live.value += by;
    this.counters.set(key, live);
    return live.value;
  }
}
