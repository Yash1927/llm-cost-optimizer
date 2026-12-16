// POST /api/intake: turns a plain-English description into workload lines for the form to show for review.
// The heavy lifting and every guard live in lib/intake/service.ts.

import { clientIp } from "@/lib/guards/limits";
import { llmConfigFromEnv } from "@/lib/intake/llm";
import { runIntake } from "@/lib/intake/service";
import { getCounterStore, ipSalt } from "@/lib/server/stores";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const outcome = await runIntake(body?.text, clientIp(request.headers), {
    config: llmConfigFromEnv(),
    store: getCounterStore(),
    ipSalt: ipSalt(),
    makeId: () => crypto.randomUUID(),
  });

  if (outcome.ok) return Response.json(outcome.result);
  const headers = outcome.retryAfter ? { "retry-after": String(outcome.retryAfter) } : undefined;
  return Response.json({ code: outcome.code, message: outcome.message }, { status: outcome.status, headers });
}
