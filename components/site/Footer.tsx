import { container, linkDark } from "@/components/ui/styles";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-night text-ash">
      <div className={`${container} flex flex-col gap-6 py-12 sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <Logo className="text-snow" />
          <p className="mt-3 text-[14px]">A free tool by Meterline. Estimates from public list prices, not quotes.</p>
        </div>
        <p className="flex gap-6 text-[14px]">
          <a href={SITE.pricingSourcesUrl} className={linkDark}>
            Price sources
          </a>
          <a href={SITE.modelTiersUrl} className={linkDark}>
            How models are rated
          </a>
          <a href={SITE.repoUrl} className={linkDark}>
            GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
