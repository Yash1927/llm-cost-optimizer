import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

// Headings: Archivo, set slightly condensed. Text: Instrument Sans. Every number: IBM Plex Mono,
// so bills read like bills and columns of figures line up.
const display = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });
const sans = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: `${SITE.name}: find the waste in your LLM bill`,
  description:
    "Describe your LLM workload and get a line-by-line plan to cut the bill: cheaper models, caching, batch and routing, with every price linked to its source. Free, no sign-up.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
