import type { ReactNode } from "react";

interface SectionHeadingProps {
  id: string;
  kicker: string;
  title: ReactNode;
  text?: ReactNode;
  /** "light" for the mist surface, "dark" for the night surface. */
  tone?: "light" | "dark";
  center?: boolean;
}

export function SectionHeading({ id, kicker, title, text, tone = "light", center }: SectionHeadingProps) {
  const dark = tone === "dark";
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className={`eyebrow ${dark ? "text-lime" : "text-lime-deep"}`}>{kicker}</p>
      <h2
        id={id}
        className={`mt-3 font-display text-[40px] leading-[0.98] font-extrabold tracking-[-0.03em] text-balance font-stretch-condensed sm:text-[52px] ${dark ? "text-snow" : "text-ink"}`}
      >
        {title}
      </h2>
      {text && <div className={`mt-4 text-[17px] leading-relaxed text-pretty ${dark ? "text-ash" : "text-muted"}`}>{text}</div>}
    </div>
  );
}
