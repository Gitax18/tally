"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./landing.module.css";

// Made-up arrivals on a made-up site, in the words the dashboard would use.
const ARRIVALS = [
  { page: "Matcha cake recipe", from: "From Instagram, Japan" },
  { page: "Opening hours", from: "From Google, Germany" },
  { page: "Spring menu", from: "From a newsletter, Canada" },
  { page: "Our story", from: "From Pinterest, Brazil" },
  { page: "Home", from: "Typed the address, India" },
  { page: "Gift boxes", from: "From Google, the UK" },
];
const PEOPLE_NOW = [4, 5, 5, 6, 5, 4, 3, 4];
const AGES = ["now", "1m ago", "3m ago"];
const EVERY_MS = 3200;

function useTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setTick((t) => t + 1), EVERY_MS);
    return () => clearInterval(id);
  }, []);
  return tick;
}

/** How many people are "on the site", changing as visitors come and go. */
export function PeopleNow() {
  const tick = useTick();
  const n = PEOPLE_NOW[tick % PEOPLE_NOW.length];
  return <>{n} people here now</>;
}

/** The newest arrivals, with a new one sliding in at the top every few seconds. */
export function LiveFeed() {
  const tick = useTick();
  // The newest three, newest first. Keys follow the arrival, so only the new row animates.
  const rows = [tick + 2, tick + 1, tick].map((n) => ({
    key: n,
    ...ARRIVALS[n % ARRIVALS.length],
  }));
  return (
    <ul className={cn("flex flex-col gap-3", styles.feed)}>
      {rows.map((row, i) => (
        <li
          key={row.key}
          className={cn(
            "flex items-start justify-between gap-3",
            i === 0 && tick > 0 && styles.arrive,
          )}
        >
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{row.page}</p>
            <p className="text-muted-foreground truncate text-xs">{row.from}</p>
          </div>
          <span className="text-faint shrink-0 text-[11px]">{AGES[i]}</span>
        </li>
      ))}
    </ul>
  );
}
