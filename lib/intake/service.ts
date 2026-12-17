// The whole plain-English intake in one testable function: check the input, rate-limit, reserve spend,
// call the model, validate its answer against the schema, settle the real cost. Every failure returns a
// clear message and the form keeps working without the AI.

import type { CounterStore } from "../guards/store";
import { checkRateLimit, hashIp, INTAKE_LIMITS, reserveSpend, settleSpend } from "../guards/limits";
import { MAX_DESCRIPTION_CHARS, MIN_DESCRIPTION_CHARS } from "./constants";
import { callIntakeModel, costUsd, IntakeError, worstCaseCostUsd, type LlmConfig } from "./llm";
import { extractionSchema, toWorkload, type IntakeResult } from "./schema";

export type IntakeFailure = "ai_off" | "bad_input" | "rate_limited" | "cap_reached" | "timeout" | "upstream" | "invalid_output";

export type IntakeOutcome =
  | { ok: true; result: IntakeResult }
  | { ok: false; status: number; code: IntakeFailure; message: string; retryAfter?: number };

const FALLBACK = "Fill in the cards below instead; it takes about a minute.";

export const INTAKE_MESSAGES: Record<IntakeFailure, string> = {
  ai_off: `The AI helper is switched off right now. ${FALLBACK}`,
  bad_input: `Please describe your usage in ${MIN_DESCRIPTION_CHARS} to ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters.`,
  rate_limited: `You have used the AI helper a lot in a short time. Try again later, or ${FALLBACK.charAt(0).toLowerCase()}${FALLBACK.slice(1)}`,
  cap_reached: `The AI helper has used up today's budget. ${FALLBACK}`,
  timeout: `The AI took too long to answer. Try again, or ${FALLBACK.charAt(0).toLowerCase()}${FALLBACK.slice(1)}`,
  upstream: `The AI helper is not responding right now. ${FALLBACK}`,
  invalid_output: `The AI's answer did not pass our checks, so we did not use it. Try rewording, or ${FALLBACK.charAt(0).toLowerCase()}${FALLBACK.slice(1)}`,
};

const STATUS: Record<IntakeFailure, number> = {
  ai_off: 503,
  bad_input: 400,
  rate_limited: 429,
  cap_reached: 503,
  timeout: 504,
  upstream: 502,
  invalid_output: 422,
};

const fail = (code: IntakeFailure, retryAfter?: number): IntakeOutcome => ({ ok: false, status: STATUS[code], code, message: INTAKE_MESSAGES[code], retryAfter });

export interface IntakeDeps {
  config: LlmConfig | null;
  store: CounterStore;
  ipSalt: string;
  makeId: () => string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export async function runIntake(text: unknown, ip: string, deps: IntakeDeps): Promise<IntakeOutcome> {
  if (!deps.config) return fail("ai_off");
  const description = typeof text === "string" ? text.trim() : "";
  if (description.length < MIN_DESCRIPTION_CHARS || description.length > MAX_DESCRIPTION_CHARS) return fail("bad_input");

  const now = deps.now?.() ?? Date.now();
  const reserved = worstCaseCostUsd(deps.config, description);
  try {
    const limit = await checkRateLimit(deps.store, "intake", hashIp(ip, deps.ipSalt), INTAKE_LIMITS, now);
    if (!limit.allowed) return fail("rate_limited", limit.retryAfter);
    if (!(await reserveSpend(deps.store, reserved, deps.config.dailyCapUsd, now))) return fail("cap_reached");
  } catch (error) {
    // Fail closed: if we cannot check the rate limit or the budget, we do not call the model.
    console.error("intake: counter store unavailable", error);
    return fail("upstream");
  }

  let reply;
  try {
    reply = await callIntakeModel(deps.config, description, deps.fetchImpl);
  } catch (error) {
    // The call may still have been billed, so the reservation stays.
    if (error instanceof IntakeError) return fail(error.code === "invalid_json" ? "invalid_output" : error.code);
    return fail("upstream");
  }

  // If settling fails, the worst-case reservation simply stays counted, which only makes the cap stricter.
  await settleSpend(deps.store, reserved, costUsd(deps.config, reply.inputTokens, reply.outputTokens), now).catch(() => undefined);

  const parsed = extractionSchema.safeParse(reply.data);
  if (!parsed.success) {
    // Log which fields failed (paths and rule only, never the visitor's text) so prompt problems show up in the logs.
    console.warn("intake: answer failed the schema", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
    return fail("invalid_output");
  }
  return { ok: true, result: toWorkload(parsed.data, deps.makeId) };
}
