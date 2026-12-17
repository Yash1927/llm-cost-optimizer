// The lead form's fields and rules. Shared by the browser form and the server, so both check the same thing.

import { z } from "zod";
import { REPORT_ID_PATTERN } from "../reports/id";

export const SPEND_BANDS = [
  { value: "under-1k", label: "Under $1k a month" },
  { value: "1k-10k", label: "$1k to $10k a month" },
  { value: "10k-50k", label: "$10k to $50k a month" },
  { value: "over-50k", label: "Over $50k a month" },
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const leadSchema = z.object({
  reportId: z.string().regex(REPORT_ID_PATTERN),
  email: z.email().max(254),
  company: optionalText(80),
  role: optionalText(60),
  spendBand: z.enum(SPEND_BANDS.map((band) => band.value) as [string, ...string[]]).optional(),
  wantsCall: z.boolean().default(false),
  intent: z.enum(["report", "price_alert"]),
  /** Honeypot: hidden from people, so anything typed here came from a bot. */
  website: z.string().max(200).optional(),
});

export type LeadInput = z.input<typeof leadSchema>;
