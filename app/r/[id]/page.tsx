// The public page for a shared report: models, volumes and savings, never an email or company name
// (those live in a separate table). Its title, description and preview image carry the savings figure.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Results } from "@/components/results/Results";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { analyzeWorkload } from "@/lib/engine/analyze";
import { usd } from "@/lib/format";
import { loadReport } from "@/lib/reports/load";
import { reportPath } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) return { title: "Report not found · TokenTrim" };

  const result = analyzeWorkload(report.lines, report.pricesAsOf);
  const title = `This team could save ${usd(result.annualSaving)} a year on LLM costs`;
  const description = `${usd(result.totals.current)} a month today, ${usd(result.totals.afterWait)} after switching models, caching and batching. Checked with TokenTrim, a free LLM cost check.`;
  return {
    title: `${title} · TokenTrim`,
    description,
    openGraph: { title, description, type: "article", url: reportPath(id), siteName: "TokenTrim" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function SharedReport({ id }: { id: string }) {
  const report = await loadReport(id);
  if (!report) notFound();
  return <Results result={analyzeWorkload(report.lines, report.pricesAsOf)} shared />;
}

function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-32 sm:px-8" aria-busy>
      <div className="h-10 w-72 animate-pulse rounded-xl bg-night-2" />
      <div className="mt-8 h-72 animate-pulse rounded-3xl bg-night-2" />
    </div>
  );
}

export default function ReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <>
      <Header />
      <main className="flex-1 bg-night pt-12 text-snow">
        <Suspense fallback={<Loading />}>{params.then(({ id }) => <SharedReport id={id} />)}</Suspense>
      </main>
      <Footer />
    </>
  );
}
