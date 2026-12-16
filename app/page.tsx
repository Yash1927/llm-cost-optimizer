import Link from "next/link";
import { Estimator } from "@/components/estimator/Estimator";
import { HowItWorks } from "@/components/HowItWorks";
import { CATALOG_VERSION, MODELS, PROVIDER_NAMES } from "@/lib/catalog/models";
import { SITE } from "@/lib/site";

const checkedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
  new Date(CATALOG_VERSION),
);
const providerCount = Object.keys(PROVIDER_NAMES).length;

export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="text-lg font-semibold tracking-tight text-ink">
          {SITE.name}
        </Link>
        <nav aria-label="Main" className="flex gap-5 text-sm text-muted">
          <a href="#how-it-works" className="hover:text-ink">
            How it works
          </a>
          <a href={SITE.pricingSourcesUrl} className="hover:text-ink">
            Price sources
          </a>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-24 sm:px-8">
        <section className="max-w-3xl pt-8 pb-12 sm:pt-14 sm:pb-16">
          <p className="text-sm font-medium text-save-strong">Free LLM cost check · no sign-up</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance text-ink sm:text-5xl">
            See what your LLM bill should really cost.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-muted">
            Describe your workload. Get a line-by-line plan to cut it, with every price linked to its official source.
          </p>
          <p className="mt-6 text-sm text-faint">
            {MODELS.length} models from {providerCount} providers · prices checked {checkedOn}
          </p>
        </section>

        <Estimator />
        <HowItWorks />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-3 px-5 py-6 text-sm text-faint sm:px-8">
          <p>
            {SITE.name} is free and keeps no account. Estimates, not quotes.
          </p>
          <a href={SITE.repoUrl} className="hover:text-ink">
            Source code
          </a>
        </div>
      </footer>
    </>
  );
}
