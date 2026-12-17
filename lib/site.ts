// Names and links used across the site, kept in one place so a rename is a one-line change.

export const SITE = {
  name: "TokenTrim",
  repoUrl: "https://github.com/Yash1927/llm-cost-optimizer",
  pricingSourcesUrl: "https://github.com/Yash1927/llm-cost-optimizer/blob/main/PRICING_SOURCES.md",
  modelTiersUrl: "https://github.com/Yash1927/llm-cost-optimizer/blob/main/MODEL_TIERS.md",
} as const;

/** The public address of the site, for emails, share links and link previews. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const reportPath = (id: string) => `/r/${id}`;
