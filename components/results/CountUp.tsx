"use client";

import { useEffect, useRef } from "react";

interface CountUpProps {
  value: number;
  format: (n: number) => string;
  durationMs?: number;
}

/**
 * Renders the final number right away (so the server HTML and screen readers get the real value),
 * then rolls the digits up from the previous value. Skipped for people who prefer reduced motion.
 */
export function CountUp({ value, format, durationMs = 900 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  useEffect(() => {
    // Update React's own text node, so React can keep managing it afterwards.
    const node = ref.current?.firstChild;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = value;
      return;
    }

    const from = shown.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      shown.current = from + (value - from) * eased;
      node.nodeValue = format(shown.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      shown.current = value;
      node.nodeValue = format(value);
    };
  }, [value, format, durationMs]);

  return <span ref={ref}>{format(value)}</span>;
}
