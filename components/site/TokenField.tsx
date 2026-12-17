"use client";

// The hero background: a field of token characters with a slow lime wave passing through it.
// One small canvas, about 24 frames a second, paused when off screen or in a background tab,
// and a single still frame for people who prefer reduced motion.

import { useEffect, useRef } from "react";

const GLYPHS = "01{}[]<>/\\$#%&*+=~:;.";
const CELL = 15;
const FRAME_MS = 1000 / 24;

export function TokenField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Phones and people who prefer less motion get no animation: it would cost battery and slow the first load.
    const skip = window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 767px)").matches;
    if (skip) return;
    const fontFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono") || "monospace";
    let cols = 0;
    let rows = 0;
    let glyphs: string[] = [];
    let frame = 0;
    let last = 0;
    let running = true;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.font = `11px ${fontFamily}`;
      cols = Math.ceil(width / CELL);
      rows = Math.ceil(height / CELL);
      glyphs = Array.from({ length: cols * rows }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const t = time / 1000;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          // Two slow waves crossing; only the crests are drawn, so the field stays sparse.
          const wave = Math.sin(x * 0.11 + t * 0.6) + Math.cos(y * 0.17 - t * 0.45) + Math.sin((x + y) * 0.05 + t * 0.3);
          const level = (wave + 3) / 6;
          if (level < 0.5) continue;
          const i = y * cols + x;
          if (Math.random() < 0.002) glyphs[i] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          const bright = level > 0.8;
          ctx.fillStyle = bright ? `rgba(198, 244, 50, ${(level - 0.6) * 1.6})` : `rgba(143, 209, 31, ${(level - 0.5) * 0.45})`;
          ctx.fillText(glyphs[i], x * CELL, y * CELL + 11);
        }
      }
    };

    const loop = (time: number) => {
      if (!running) return;
      if (time - last >= FRAME_MS) {
        draw(time);
        last = time;
      }
      frame = requestAnimationFrame(loop);
    };

    const start = () => {
      if (document.hidden) return;
      running = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    // Start only once the page is idle, so the animation never competes with the first paint or hydration.
    let observer: IntersectionObserver | null = null;
    const begin = () => {
      resize();
      draw(performance.now());
      observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
      observer.observe(canvas);
    };
    const idle = window.requestIdleCallback ? window.requestIdleCallback(begin, { timeout: 2500 }) : window.setTimeout(begin, 1500);
    const onVisibility = () => (document.hidden ? stop() : start());
    const onResize = () => {
      resize();
      draw(performance.now());
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", onResize);

    return () => {
      stop();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_70%_75%_at_70%_45%,black_25%,transparent_80%)]"
    />
  );
}
