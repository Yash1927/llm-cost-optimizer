// POST /api/reports: saves the workload and returns its public share link. See lib/leads/service.ts.

import { clientIp } from "@/lib/guards/limits";
import { createReport } from "@/lib/leads/service";
import { serviceDeps } from "@/lib/server/deps";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const outcome = await createReport(body, clientIp(request.headers), serviceDeps());
  return outcome.ok ? Response.json(outcome.data, { status: 201 }) : Response.json({ message: outcome.message }, { status: outcome.status });
}
