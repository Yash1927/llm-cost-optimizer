import Link from "next/link";
import { button, container } from "@/components/ui/styles";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className={`${container} flex h-20 items-center justify-between`}>
        <Link href="/" aria-label="TokenTrim home" className="text-snow">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-7 text-[14px] text-ash">
          <a href="#how-it-works" className="hidden transition-colors hover:text-snow md:inline">
            How it works
          </a>
          <a href="#faq" className="hidden transition-colors hover:text-snow md:inline">
            FAQ
          </a>
          <a href="#workload" className={`${button.lime} h-10 px-5 text-[14px]`}>
            Check my bill
          </a>
        </nav>
      </div>
    </header>
  );
}
