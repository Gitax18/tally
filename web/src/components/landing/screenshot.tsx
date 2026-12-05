import { getImageProps } from "next/image";
import { cn } from "@/lib/utils";
import dark from "./dashboard-dark.png";
import light from "./dashboard-light.png";
import styles from "./landing.module.css";

const common = {
  alt: "The tally dashboard for one website: visitors, visits and page views with their change from the previous period, a chart of the last 30 days, and lists of sources, pages, countries and devices.",
  sizes: "(min-width: 1200px) 1104px, 100vw",
};

/**
 * The real dashboard in the reader's own theme. A <picture> lets the browser download only the
 * screenshot that matches. The screenshots are full pages, so the frame shows the top of it.
 */
export function Screenshot({ className }: { className?: string }) {
  const {
    props: { srcSet: darkSrcSet },
  } = getImageProps({ ...common, src: dark });
  const { props } = getImageProps({ ...common, src: light });
  return (
    <div
      className={cn(
        "border-border bg-card shadow-lift aspect-[4/3] overflow-hidden rounded-[1.125rem] border sm:aspect-[16/10]",
        styles.reveal,
        className,
      )}
    >
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={darkSrcSet} />
        <img {...props} alt={common.alt} className="h-full w-full object-cover object-top" />
      </picture>
    </div>
  );
}
