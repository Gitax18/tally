"use client";

import { useEffect, useState } from "react";

const numbers = new Intl.NumberFormat("en-US");

function format(value: number, kind: "number" | "duration"): string {
  if (kind === "duration") {
    const total = Math.round(value);
    return `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
  }
  return numbers.format(Math.round(value));
}

/**
 * A number that counts up from zero once, as part of the hero's load sequence. The server renders
 * the final value, so it is right without JavaScript, with reduced motion, and when the page
 * hydrates late (then a reset to zero would only look like a glitch).
 */
export function CountUp({
  to,
  kind = "number",
  delay = 700,
  duration = 1500,
}: {
  to: number;
  kind?: "number" | "duration";
  delay?: number;
  duration?: number;
}) {
  const [value, setValue] = useState(to);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (performance.now() > 1500) return;
    const start = performance.now() + delay;
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setValue(to * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, delay, duration]);

  return <>{format(value, kind)}</>;
}
