// The link-preview image (Open Graph and X): the savings figure big and lime on the dark brand surface.
// Used by the home page and by every shared report, so a shared link always shows its own number.

import { ImageResponse } from "next/og";
import type { WorkloadResult } from "../engine/types";
import { percent, usd } from "../format";

export const OG_SIZE = { width: 1200, height: 630 };

const COLORS = { night: "#0b0c0a", lime: "#c6f432", snow: "#f3f5ef", ash: "#b3b9ae", dim: "#868d82", line: "#2a2e28" };

function Mark() {
  return (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, width: 64, height: 64, borderRadius: 18, background: COLORS.lime, padding: "0 16px" }}>
      <div style={{ width: 32, height: 9, borderRadius: 5, background: COLORS.night }} />
      <div style={{ width: 18, height: 9, borderRadius: 5, background: COLORS.night }} />
    </div>
  );
}

export function renderOgImage(result: WorkloadResult | null): ImageResponse {
  const share = result && result.totals.current > 0 ? result.monthlySaving / result.totals.current : 0;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, background: COLORS.night, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Mark />
          <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: COLORS.snow }}>TokenTrim</div>
        </div>

        {result ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, color: COLORS.ash }}>This team could save</div>
            <div style={{ display: "flex", fontSize: 132, fontWeight: 800, color: COLORS.lime, letterSpacing: -4, lineHeight: 1.05 }}>{usd(result.annualSaving)} a year</div>
            <div style={{ display: "flex", fontSize: 38, color: COLORS.snow }}>
              {percent(share)} off a {usd(result.totals.current)} a month LLM bill
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 104, fontWeight: 800, color: COLORS.snow, letterSpacing: -3, lineHeight: 1 }}>Find the waste in</div>
            <div style={{ display: "flex", fontSize: 104, fontWeight: 800, color: COLORS.lime, letterSpacing: -3, lineHeight: 1.1 }}>your LLM bill.</div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", borderTop: `2px solid ${COLORS.line}`, paddingTop: 28, fontSize: 28, color: COLORS.dim }}>
          <div style={{ display: "flex" }}>Free LLM cost check by Meterline</div>
          <div style={{ display: "flex" }}>Every price linked to its source</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
