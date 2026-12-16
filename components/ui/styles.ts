// Shared class names so every button, link and container behaves the same across the site.

const focus = "focus-visible:outline-none focus-visible:ring-4";

export const button = {
  /** Main action on dark surfaces. */
  lime: `inline-flex h-12 items-center justify-center gap-2 rounded-full bg-lime px-6 text-[15px] font-semibold text-night transition hover:brightness-95 active:scale-[0.98] ${focus} focus-visible:ring-lime/40`,
  /** Main action on light surfaces. */
  dark: `inline-flex h-13 items-center justify-center gap-2 rounded-full bg-night px-7 text-[16px] font-semibold text-snow transition hover:bg-night-3 active:scale-[0.98] ${focus} focus-visible:ring-night/20`,
  /** Secondary action on dark surfaces. */
  ghostDark: `inline-flex h-12 items-center justify-center gap-2 rounded-full border border-night-line px-6 text-[15px] font-medium text-snow transition hover:border-ash-dim hover:bg-night-2 ${focus} focus-visible:ring-snow/20`,
  /** Secondary action on light surfaces. */
  ghostLight: `inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-card px-6 text-[15px] font-medium text-ink transition hover:border-ink ${focus} focus-visible:ring-night/10`,
};

export const linkDark = "underline decoration-night-line underline-offset-4 transition-colors hover:text-snow hover:decoration-lime";
export const linkLight = "underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink";

export const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";
