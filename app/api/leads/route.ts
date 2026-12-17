// POST /api/leads: saves an email for a report (or a price-drop alert) and sends the report by email.

import { clientIp } from "@/lib/guards/limits";
import { submitLead } from "@/lib/leads/service";
import { serviceDeps } from "@/lib/server/deps";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const outcome = await submitLead(body, clientIp(request.headers), serviceDeps());
  return outcome.ok ? Response.json(outcome.data) : Response.json({ message: outcome.message }, { status: outcome.status });
}
