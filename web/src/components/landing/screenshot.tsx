import Image from "next/image";
import { cn } from "@/lib/utils";
import dashboard from "./dashboard.png";
import styles from "./landing.module.css";

/**
 * The real dashboard, set on a cobalt-tinted mat. The screenshot is a full page, so the frame
 * shows the top of it.
 */
export function Screenshot({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "bg-accent-soft border-accent-tint rounded-[1.75rem] border p-2 sm:p-3",
        styles.reveal,
        className,
      )}
    >
      <div className="border-border bg-card shadow-lift aspect-[4/3] overflow-hidden rounded-[1.25rem] border sm:aspect-[16/10]">
        <Image
          src={dashboard}
          alt="The tally dashboard for one website: visitors, visits and page views with their change from the previous period, a chart of the last 30 days, and lists of sources, pages, countries and devices."
          sizes="(min-width: 1200px) 1080px, 100vw"
          className="h-full w-full object-cover object-top"
        />
      </div>
    </div>
  );
}
