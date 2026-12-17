// Link preview for a shared report: its own savings figure.

import { analyzeWorkload } from "@/lib/engine/analyze";
import { OG_SIZE, renderOgImage } from "@/lib/og/image";
import { loadReport } from "@/lib/reports/load";

export const alt = "How much this team could save on LLM costs, checked with TokenTrim";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await loadReport(id);
  return renderOgImage(report ? analyzeWorkload(report.lines, report.pricesAsOf) : null);
}
