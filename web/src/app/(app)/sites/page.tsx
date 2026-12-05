import { AlertTriangle, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TallyMark } from "@/components/logo";
import { Sparkline } from "@/components/sparkline";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api";
import { formatBytes, formatNumber } from "@/lib/format";
import type { Usage } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sites" };

export default async function SitesPage() {
  const [sites, usage] = await Promise.all([api.sites(), api.usage()]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em]">Sites</h1>
        <Link href="/sites/new" className={buttonVariants({ variant: "accent", size: "sm" })}>
          <Plus aria-hidden />
          Add site
        </Link>
      </div>

      {sites.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 border-dashed px-6 py-16 text-center shadow-none">
          <TallyMark className="size-10" />
          <p className="font-display mt-2 text-lg font-semibold">No sites yet</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            Add a site to get its tracking snippet. Visits show up here as soon as the snippet is on
            a page.
          </p>
          <Link href="/sites/new" className={buttonVariants({ variant: "accent", size: "sm" })}>
            Add your first site
          </Link>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((s) => (
            <li key={s.id}>
              <Link
                href={`/sites/${s.id}`}
                className="group focus-visible:outline-accent block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Card className="group-hover:border-accent-tint group-hover:shadow-lift flex flex-col gap-5 p-5 transition-[border-color,box-shadow] duration-200">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="bg-accent-soft text-accent font-display grid size-9 shrink-0 place-items-center rounded-[0.625rem] text-base font-bold uppercase"
                      aria-hidden
                    >
                      {s.name.charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display truncate text-[17px] font-semibold tracking-[-0.015em]">
                        {s.name}
                      </p>
                      <p className="text-muted-foreground truncate text-sm">{s.domain}</p>
                    </div>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="tabular font-display text-3xl font-semibold tracking-[-0.03em]">
                        {formatNumber(s.visitors_24h)}
                      </p>
                      <p className="text-muted-foreground text-xs">visitors in the last 24 hours</p>
                    </div>
                    <Sparkline
                      values={s.sparkline}
                      label={`Daily visitors over 7 days: ${s.sparkline.join(", ")}`}
                    />
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <StorageMeter usage={usage} />
    </div>
  );
}

function StorageMeter({ usage }: { usage: Usage }) {
  const pct = Math.min(100, usage.percent);
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">Database storage</span>
        <span className="text-muted-foreground tabular">
          {formatBytes(usage.database_bytes)} of {formatBytes(usage.limit_bytes)} ({usage.percent}%)
        </span>
      </div>
      <div
        className="bg-accent-soft h-2 overflow-hidden rounded-full"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Database storage used"
      >
        <div
          className={cn("h-full rounded-full", usage.warn ? "bg-warn" : "bg-accent")}
          style={{ width: `${pct}%` }}
        />
      </div>
      {usage.warn ? (
        <p className="text-warn flex items-start gap-2 text-sm" role="alert">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          The database is over 80% full. Heroku Essential plans stop accepting writes when full, so
          new events would be lost: upgrade the plan or lower RETENTION_MONTHS.
        </p>
      ) : null}
    </Card>
  );
}
