import Link from "next/link";
import { cn } from "@/lib/utils";

/** The mark: a group of five tally marks, four strokes and the one across them. */
export function TallyMark({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className={inverted ? "fill-white" : "fill-accent"} />
      <path
        d="M9.5 9.5v13M13.5 9.5v13M17.5 9.5v13M21.5 9.5v13M7 20.5L24.5 11"
        className={inverted ? "stroke-accent" : "stroke-accent-foreground"}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="font-display focus-visible:outline-accent flex items-center gap-2 rounded-control text-xl font-bold tracking-[-0.03em] focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <TallyMark />
      tally
    </Link>
  );
}
