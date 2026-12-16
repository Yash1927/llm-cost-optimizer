// Abuse and cost protection for the LLM endpoint and the lead form.
// Rate limits count requests per hashed IP in fixed windows. The spend cap reserves the worst-case
// cost of a call before making it, so even many requests at once cannot push past the cap.

import { createHash } from "node:crypto";
import type { CounterStore } from "./store";

export const INTAKE_LIMITS = { perTenMinutes: 5, perDay: 20 } as const;
export const LEAD_LIMITS = { perTenMinutes: 5, perDay: 30 } as const;

const TEN_MINUTES = 600;
const ONE_DAY = 86_400;
/** Money is counted in micro-dollars so the counters stay whole numbers. */
const MICRO = 1_000_000;

export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** The caller's IP from the proxy headers Vercel sets. Falls back to "unknown", which then shares one limit. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}

const dayKey = (nowMs: number) => new Date(nowMs).toISOString().slice(0, 10);

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the window that blocked the request resets. */
  retryAfter: number;
}

export async function checkRateLimit(
  store: CounterStore,
  scope: string,
  ipHash: string,
  limits: { perTenMinutes: number; perDay: number },
  nowMs: number = Date.now(),
): Promise<RateLimitResult> {
  const window = Math.floor(nowMs / 1000 / TEN_MINUTES);
  const short = await store.add(`${scope}:${ipHash}:10m:${window}`, 1, TEN_MINUTES);
  if (short > limits.perTenMinutes) return { allowed: false, retryAfter: TEN_MINUTES - (Math.floor(nowMs / 1000) % TEN_MINUTES) };
  const long = await store.add(`${scope}:${ipHash}:day:${dayKey(nowMs)}`, 1, ONE_DAY);
  if (long > limits.perDay) return { allowed: false, retryAfter: ONE_DAY - (Math.floor(nowMs / 1000) % ONE_DAY) };
  return { allowed: true, retryAfter: 0 };
}

/**
 * Reserve the worst-case cost of one call against today's cap. Returns false when the call could take
 * today's spend past the cap; the reservation stays counted either way, which only makes the cap stricter.
 */
export async function reserveSpend(store: CounterStore, worstCaseUsd: number, capUsd: number, nowMs: number = Date.now()): Promise<boolean> {
  const total = await store.add(`spend:${dayKey(nowMs)}`, Math.ceil(worstCaseUsd * MICRO), ONE_DAY);
  return total <= capUsd * MICRO;
}

/** After the call, swap the reservation for the real cost (usually a refund, since the reservation is the worst case). */
export async function settleSpend(store: CounterStore, reservedUsd: number, actualUsd: number, nowMs: number = Date.now()): Promise<void> {
  const difference = Math.ceil(actualUsd * MICRO) - Math.ceil(reservedUsd * MICRO);
  if (difference !== 0) await store.add(`spend:${dayKey(nowMs)}`, difference, ONE_DAY);
}
