// The one transactional email: "here is your report". Sent through Resend's REST API with fetch, so no
// SDK is needed. Returns false (and the lead is still saved) when email is not configured or fails.

import { usd } from "../format";

export interface ReportEmail {
  to: string;
  reportUrl: string;
  annualSaving: number;
  currentMonthly: number;
  optimisedMonthly: number;
  wantsCall: boolean;
  intent: "report" | "price_alert";
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function reportEmailContent(email: ReportEmail): { subject: string; text: string; html: string } {
  const subject =
    email.intent === "price_alert" ? "You're on the list: we'll tell you when your LLM prices drop" : `Your LLM savings report: ${usd(email.annualSaving)} a year`;
  const lines = [
    email.intent === "price_alert"
      ? "Thanks. We'll email you when a provider changes prices and your numbers move."
      : `You could save ${usd(email.annualSaving)} a year: ${usd(email.currentMonthly)} a month today, ${usd(email.optimisedMonthly)} after the changes.`,
    `Your report: ${email.reportUrl}`,
    email.wantsCall ? "You asked for a call with Meterline. Someone will reply to this email to find a time." : "",
    "TokenTrim, a free tool by Meterline. Estimates from public list prices, not quotes.",
  ].filter(Boolean);
  const url = escapeHtml(email.reportUrl);
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d0f0c;max-width:520px">
<p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#456f0b;margin:0 0 8px">TokenTrim</p>
${lines.slice(0, -1).map((line) => `<p>${escapeHtml(line).replace(url, `<a href="${url}" style="color:#0d0f0c">${url}</a>`)}</p>`).join("\n")}
<p><a href="${url}" style="display:inline-block;background:#0b0c0a;color:#c6f432;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Open my report</a></p>
<p style="font-size:12px;color:#646b60">${escapeHtml(lines[lines.length - 1])}</p>
</div>`;
  return { subject, text: lines.join("\n\n"), html };
}

export async function sendReportEmail(email: ReportEmail, env: Record<string, string | undefined> = process.env, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return false;
  const { subject, text, html } = reportEmailContent(email);
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: env.RESEND_FROM, to: [email.to], subject, text, html }),
      signal: AbortSignal.timeout(8_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
