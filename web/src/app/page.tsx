import {
  Activity,
  BookOpenText,
  Clock,
  Compass,
  Cookie,
  EyeOff,
  Feather,
  FileText,
  Globe,
  LockKeyhole,
  Server,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GitHubMark } from "@/components/landing/github-mark";
import styles from "@/components/landing/landing.module.css";
import { Preview } from "@/components/landing/preview";
import { Screenshot } from "@/components/landing/screenshot";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The public landing page. Only instances that set LANDING_PAGE=true show it; everywhere else "/"
// goes straight to the dashboard, so a self-hosted dashboard stays private and out of search.

const REPO = "https://github.com/Gitax18/tally";
const GUIDE = `${REPO}/blob/main/docs/self-hosting.md`;
const PRIVACY = `${REPO}/blob/main/docs/privacy.md`;

export const metadata: Metadata = {
  title: { absolute: "tally: website stats without the spying" },
  description:
    "Free, open-source website stats. See how many people visit, what they read and how they found you, without cookies or consent pop-ups.",
  robots: { index: true, follow: true },
};

const SEES = [
  {
    icon: Users,
    title: "How many people visit",
    text: "Visitors, visits and page views, and whether they are going up or down.",
  },
  {
    icon: Compass,
    title: "How they found you",
    text: "Search engines, social media, newsletters and other websites, including your own campaign links.",
  },
  {
    icon: FileText,
    title: "What they read",
    text: "Your most popular pages, and the pages where people arrive and leave.",
  },
  {
    icon: Clock,
    title: "How long they stay",
    text: "Time actually spent looking at a page, not how long a tab sat open in the background.",
  },
  {
    icon: Globe,
    title: "Where they are",
    text: "Their countries, and whether they use a phone, a tablet or a computer.",
  },
  {
    icon: Activity,
    title: "Who is there right now",
    text: "A live count of people on your site, refreshed every 30 seconds.",
  },
];

const PROMISES = [
  {
    icon: Cookie,
    title: "No cookie banner",
    text: "tally stores nothing on your visitors' devices, so in most places there is nothing to ask permission for.",
  },
  {
    icon: EyeOff,
    title: "Nobody is identified",
    text: "Visits are counted, people are not profiled. IP addresses are never saved, and nothing follows anyone to other sites.",
  },
  {
    icon: Server,
    title: "Your numbers stay yours",
    text: "Everything is kept in your own database. Nobody else can look at it or sell it.",
  },
  {
    icon: Feather,
    title: "Your site stays fast",
    text: "The script that counts visits weighs less than one kilobyte, so your pages load as quickly as before.",
  },
];

function GetIt({ className }: { className?: string }) {
  return (
    <a
      href={REPO}
      className={cn(buttonVariants({ variant: "accent" }), "h-11 px-5 text-sm", className)}
    >
      <GitHubMark className="size-4" />
      Get tally on GitHub
    </a>
  );
}

export default function LandingPage() {
  if (process.env.LANDING_PAGE !== "true") redirect("/sites");

  return (
    <div className={cn("flex min-h-screen flex-col", styles.page)}>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1">
          <a href={REPO} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <GitHubMark />
            GitHub
          </a>
          <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <LockKeyhole aria-hidden />
            Admin login
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className={cn("absolute inset-0 -z-10", styles.grid)} />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 sm:pt-16 lg:grid-cols-[1fr_1.02fr] lg:gap-16 lg:pt-20 lg:pb-28">
            <div className="flex flex-col items-start">
              <h1
                className={cn(
                  "max-w-[13ch] text-[2.75rem] text-balance leading-[1.02] font-bold tracking-[-0.035em] sm:text-6xl lg:text-[4.25rem]",
                  styles.rise,
                )}
              >
                Website stats without the spying.
              </h1>
              <p
                className={cn(
                  "text-muted-foreground mt-6 max-w-[34rem] text-lg leading-relaxed",
                  styles.rise,
                )}
                style={{ "--d": "0.08s" } as React.CSSProperties}
              >
                tally shows how many people visit your website, which pages they read and how they
                found you. No cookies, no consent pop-ups, and nothing that follows people around
                the web.
              </p>
              <div
                className={cn("mt-8 flex flex-wrap gap-3", styles.rise)}
                style={{ "--d": "0.16s" } as React.CSSProperties}
              >
                <GetIt />
                <a
                  href="#how-it-works"
                  className={cn(buttonVariants({ variant: "secondary" }), "h-11 px-5 text-sm")}
                >
                  See how it works
                </a>
              </div>
              <p
                className={cn("text-muted-foreground mt-5 text-sm", styles.rise)}
                style={{ "--d": "0.22s" } as React.CSSProperties}
              >
                Free and open source. You run your own copy, so the numbers are only yours.
              </p>
            </div>

            <div>
              <p className="sr-only">
                An example of what tally shows for a website: visitors, page views and time on page
                for the last 30 days, a chart of daily visitors, where visitors came from, and the
                people arriving right now.
              </p>
              <Preview />
            </div>
          </div>
        </section>

        <section className="border-border border-t">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <h2 className="max-w-[24ch] text-3xl font-bold tracking-[-0.025em] text-balance sm:text-4xl">
              The numbers that matter, on one screen
            </h2>
            <p className="text-muted-foreground mt-4 max-w-[40rem] leading-relaxed">
              Open your dashboard and it is all there for every site you add, each number compared
              with the period before. Look at today, the last 30 days, the last 12 months or any
              dates you choose.
            </p>
            <Screenshot className="mt-12" />
            <ul className="mt-14 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {SEES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="bg-accent-soft text-accent grid size-9 shrink-0 place-items-center rounded-lg">
                    <Icon className="size-[1.125rem]" aria-hidden />
                  </span>
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className="text-muted-foreground mt-0.5 text-[15px] leading-relaxed">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-surface-2/60 border-border border-t">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <h2 className="text-3xl font-bold tracking-[-0.025em] text-balance sm:text-4xl">
              Kind to your visitors
            </h2>
            <p className="text-muted-foreground mt-4 max-w-[36rem] leading-relaxed">
              tally counts visits without collecting anything that could identify a person.
            </p>
            <ul className="border-border lg:divide-border mt-12 grid gap-y-10 border-t pt-10 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:border-b lg:pt-0">
              {PROMISES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="lg:px-6 lg:py-8 lg:first:pl-0">
                  <Icon className="text-accent size-6" aria-hidden />
                  <p className="mt-4 font-semibold">{title}</p>
                  <p className="text-muted-foreground mt-1.5 text-[15px] leading-relaxed">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="border-border scroll-mt-6 border-t">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <h2 className="text-3xl font-bold tracking-[-0.025em] text-balance sm:text-4xl">
              Three steps to your own stats
            </h2>
            <ol className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-8">
              <Step n={1} title="Set up your own copy">
                The guide on GitHub walks you through putting tally online. Hosting costs about $12
                a month, however many sites you add, and tally itself is free.
              </Step>
              <Step n={2} title="Add one line to your site">
                tally gives each site one line to paste into its pages. Most website builders have a
                box for exactly this.
                <code className="bg-card border-border text-foreground mt-4 block overflow-x-auto rounded-lg border px-3 py-2.5 font-mono text-[12.5px] whitespace-nowrap">
                  {'<script defer src="https://a.your-site.com/s/k3j9x2a0bq.js"></script>'}
                </code>
              </Step>
              <Step n={3} title="Watch visitors arrive">
                Visits show up on your dashboard within seconds of someone opening a page.
              </Step>
            </ol>
            <p className="text-muted-foreground mt-12 max-w-[44rem] leading-relaxed">
              Not technical? The guide explains every step in order, or a developer friend can set
              it up for you.{" "}
              <a
                href={GUIDE}
                className="text-accent font-semibold underline-offset-4 hover:underline"
              >
                Read the setup guide
              </a>
            </p>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6 sm:pb-24">
          <div
            className={cn(
              "border-border mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-[1.25rem] border px-6 py-12 sm:px-12 sm:py-16",
              styles.gridPanel,
            )}
          >
            <h2 className="max-w-[16ch] text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
              Your site, your numbers.
            </h2>
            <p className="text-muted-foreground max-w-[34rem] text-lg leading-relaxed">
              tally is free, open source and yours to run. Everything you need to set it up is on
              GitHub.
            </p>
            <div className="flex flex-wrap gap-3">
              <GetIt />
              <a
                href={GUIDE}
                className={cn(buttonVariants({ variant: "secondary" }), "h-11 px-5 text-sm")}
              >
                <BookOpenText aria-hidden />
                Read the setup guide
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-border border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span>Free and open source under the MIT license.</span>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <a href={REPO} className="hover:text-foreground">
              GitHub
            </a>
            <a href={GUIDE} className="hover:text-foreground">
              Setup guide
            </a>
            <a href={PRIVACY} className="hover:text-foreground">
              How tally handles data
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col">
      <span className="bg-accent text-accent-foreground grid size-9 place-items-center rounded-full text-sm font-bold">
        {n}
      </span>
      <p className="mt-5 text-lg font-semibold">{title}</p>
      <div className="text-muted-foreground mt-2 text-[15px] leading-relaxed">{children}</div>
    </li>
  );
}
