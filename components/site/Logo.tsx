// The mark: two bars, the second one trimmed. Drawn here, no icon library.

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
        <rect width="28" height="28" rx="8" fill="var(--color-lime)" />
        <rect x="7" y="8.5" width="14" height="4" rx="2" fill="var(--color-night)" />
        <rect x="7" y="15.5" width="8" height="4" rx="2" fill="var(--color-night)" />
      </svg>
      <span className="font-display text-[21px] font-bold tracking-[-0.02em] font-stretch-semi-condensed">TokenTrim</span>
    </span>
  );
}
