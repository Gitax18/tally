import { cn } from "@/lib/utils";
import { CountUp } from "./count-up";
import styles from "./landing.module.css";
import { LiveFeed, PeopleNow } from "./live-feed";

// Thirty days of made-up visitors for the chart, with last period's as the dashed line.
const DAYS = [
  28, 31, 35, 30, 26, 22, 25, 33, 38, 41, 37, 33, 29, 31, 40, 44, 47, 43, 39, 35, 38, 46, 52, 55,
  50, 46, 44, 51, 58, 62,
];
const PREVIOUS = [
  24, 26, 29, 27, 23, 20, 21, 27, 30, 32, 29, 27, 24, 25, 30, 33, 34, 32, 29, 27, 29, 33, 36, 38,
  35, 33, 31, 35, 38, 40,
];
const SOURCES = [
  { name: "Google", share: 46 },
  { name: "Instagram", share: 22 },
  { name: "Typed the address", share: 18 },
  { name: "Newsletter", share: 14 },
];

const TOP_SHARE = Math.max(...SOURCES.map((s) => s.share));

const W = 440;
const H = 120;
const MAX = 70;

const f = (n: number) => n.toFixed(1);

function point(value: number, i: number, count: number): [number, number] {
  return [(i / (count - 1)) * W, H - (value / MAX) * H];
}

/** A smooth line through the points: curving through each point to the next midpoint. */
function linePath(values: number[]): string {
  let d = "";
  let prev: [number, number] | null = null;
  for (const [i, v] of values.entries()) {
    const [x, y] = point(v, i, values.length);
    d += prev
      ? ` Q${f(prev[0])},${f(prev[1])} ${f((prev[0] + x) / 2)},${f((prev[1] + y) / 2)}`
      : `M${f(x)},${f(y)}`;
    prev = [x, y];
  }
  return prev ? `${d} T${f(prev[0])},${f(prev[1])}` : d;
}

function Metric({
  label,
  change,
  children,
}: {
  label: string;
  change?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="tabular mt-1 flex items-baseline gap-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
        {children}
        {change ? <span className="text-ok text-xs font-semibold">{change}</span> : null}
      </p>
    </div>
  );
}

/**
 * The hero's picture of the product: a small dashboard for a made-up site that fills in on load
 * and keeps receiving visitors. It is decoration, so it is hidden from screen readers; the page
 * describes it in words next to it.
 */
export function Preview({ className }: { className?: string }) {
  const line = linePath(DAYS);
  const area = `${line} L${W},${H} L0,${H} Z`;
  const [lastX, lastY] = point(DAYS.at(-1) ?? 0, DAYS.length - 1, DAYS.length);

  return (
    <div
      aria-hidden
      className={cn(
        "bg-card border-border shadow-lift rounded-[1.125rem] border p-5 sm:p-6",
        styles.rise,
        className,
      )}
      style={{ "--d": "0.25s" } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="bg-accent-soft text-accent grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-bold">
            Y
          </span>
          <span className="truncate text-sm font-semibold">your-site.com</span>
        </div>
        <span className="text-muted-foreground flex shrink-0 items-center gap-2 text-xs">
          <span className="relative flex size-2">
            <span className={cn("bg-accent absolute inset-0 rounded-full", styles.ping)} />
            <span className="bg-accent relative size-2 rounded-full" />
          </span>
          <PeopleNow />
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Metric label="Visitors" change="+12%">
          <CountUp to={1284} />
        </Metric>
        <Metric label="Page views" change="+8%">
          <CountUp to={3907} />
        </Metric>
        <Metric label="Time on page">
          <CountUp to={102} kind="duration" />
        </Metric>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-5 h-auto w-full overflow-visible">
        <defs>
          <linearGradient id="preview-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-line)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--chart-line)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--chart-grid)" />
        ))}
        <path
          d={linePath(PREVIOUS)}
          fill="none"
          stroke="var(--chart-previous)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          className={styles.previous}
        />
        <path d={area} fill="url(#preview-fill)" className={styles.area} />
        <path
          d={line}
          pathLength={1}
          fill="none"
          stroke="var(--chart-line)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={styles.line}
        />
        <circle
          cx={lastX}
          cy={lastY}
          r="4.5"
          fill="var(--card)"
          stroke="var(--chart-line)"
          strokeWidth="2.5"
          className={styles.dot}
        />
      </svg>
      <div className="text-faint mt-1.5 flex justify-between text-[11px]">
        <span>30 days ago</span>
        <span>Today</span>
      </div>

      <div className="border-border mt-5 grid gap-5 border-t pt-5 sm:grid-cols-[1.15fr_1fr] sm:gap-6">
        <div>
          <p className="mb-3 text-xs font-semibold">How they found you</p>
          <ul className="flex flex-col gap-2.5">
            {SOURCES.map((s, i) => (
              <li key={s.name} className="text-[13px]">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{s.name}</span>
                  <span className="tabular text-muted-foreground">{s.share}%</span>
                </div>
                <div className="bg-surface-2 mt-1 h-1.5 overflow-hidden rounded-full">
                  <div
                    className={cn("bg-accent h-full rounded-full", styles.bar)}
                    style={
                      {
                        width: `${(s.share / TOP_SHARE) * 100}%`,
                        "--d": `${1.1 + i * 0.12}s`,
                      } as React.CSSProperties
                    }
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold">Just arrived</p>
          <LiveFeed />
        </div>
      </div>
    </div>
  );
}
