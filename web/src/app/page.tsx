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
    text: "The script that counts visits weighs less than one kilobyte and never holds up your pages from appearing.",
  },
];

function GetIt({ className }: { className?: string }) {
  return (
    <a href={REPO} className={cn(buttonVariants({ variant: "accent", size: "lg" }), className)}>
      <GitHubMark className="size-4" />
      Get tally on GitHub
    </a>
  );
}

export default function LandingPage() {
  if (process.env.LANDING_PAGE !== "true") redirect("/sites");

  return (
    <div className={cn("relative isolate flex min-h-screen flex-col overflow-x-clip", styles.page)}>
      {/* Behind the header and the hero: ledger lines and a wash of cobalt light. */}
      <div
        aria-hidden
        className={cn("ruled absolute inset-x-0 top-0 -z-10 h-[60rem]", styles.heroRules)}
      />
      <div aria-hidden className={cn("absolute -z-10", styles.glow)} />
      <header className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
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
        <section>
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-20 sm:px-6 sm:pt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pt-16 lg:pb-28">
            <div className="flex flex-col items-start">
              <h1
                className={cn(
                  "font-display max-w-[12ch] text-[3rem] leading-[0.98] font-bold tracking-[-0.045em] text-balance sm:text-[4rem] lg:text-[4.75rem]",
                  styles.rise,
                )}
              >
                Website stats without the spying.
              </h1>
              <p
                className={cn(
                  "text-muted-foreground mt-7 max-w-[33rem] text-lg leading-relaxed",
                  styles.rise,
                )}
                style={{ "--d": "0.08s" } as React.CSSProperties}
              >
                tally shows how many people visit your website, which pages they read and how they
                found you. No cookies, no consent pop-ups, and nothing that follows people around
                the web.
              </p>
              <div
                className={cn("mt-9 flex flex-wrap gap-3", styles.rise)}
                style={{ "--d": "0.16s" } as React.CSSProperties}
              >
                <GetIt />
                <a
                  href="#how-it-works"
                  className={buttonVariants({ variant: "secondary", size: "lg" })}
                >
                  See how it works
                </a>
              </div>
              <p
                className={cn("text-muted-foreground mt-6 text-sm", styles.rise)}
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

        <section>
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 className="font-display max-w-[20ch] text-4xl font-bold tracking-[-0.035em] text-balance sm:text-5xl">
              The numbers that matter, on one screen
            </h2>
            <p className="text-muted-foreground mt-5 max-w-[40rem] text-lg leading-relaxed">
              Open your dashboard and it is all there for every site you add, each number compared
              with the period before. Look at today, the last 30 days, the last 12 months or any
              dates you choose.
            </p>
            <Screenshot className="mt-12" />
            <ul className="mt-16 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {SEES.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className="bg-accent-soft text-accent grid size-10 place-items-center rounded-[0.75rem]">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <p className="font-display mt-4 text-lg font-semibold tracking-[-0.015em]">
                    {title}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[15px] leading-relaxed">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-card border-border border-y">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <div>
              <h2 className="font-display text-4xl font-bold tracking-[-0.035em] text-balance sm:text-5xl">
                Kind to your visitors
              </h2>
              <p className="text-muted-foreground mt-5 max-w-[26rem] text-lg leading-relaxed">
                tally counts visits without collecting anything that could identify a person.
              </p>
              <a
                href={PRIVACY}
                className="text-accent mt-6 inline-block font-semibold underline-offset-4 hover:underline"
              >
                How tally handles data
              </a>
            </div>
            <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
              {PROMISES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="border-accent-tint border-l-2 pl-5">
                  <Icon className="text-accent size-6" aria-hidden />
                  <p className="font-display mt-3 text-lg font-semibold tracking-[-0.015em]">
                    {title}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[15px] leading-relaxed">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-6">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <h2 className="font-display text-4xl font-bold tracking-[-0.035em] text-balance sm:text-5xl">
              Three steps to your own stats
            </h2>
            <ol className="mt-14 grid gap-12 lg:grid-cols-3 lg:gap-10">
              <Step n={1} title="Set up your own copy">
                The guide on GitHub walks you through putting tally online. Hosting costs about $12
                a month, however many sites you add, and tally itself is free.
              </Step>
              <Step n={2} title="Add one line to your site">
                tally gives each site one line to paste into its pages. Most website builders have a
                box for exactly this.
                <code className="bg-accent-soft/60 border-accent-tint text-foreground mt-4 block overflow-x-auto rounded-[0.625rem] border px-3 py-2.5 font-mono text-[12.5px] whitespace-nowrap">
                  {'<script defer src="https://a.your-site.com/s/k3j9x2a0bq.js"></script>'}
                </code>
              </Step>
              <Step n={3} title="Watch visitors arrive">
                Visits show up on your dashboard within seconds of someone opening a page.
              </Step>
            </ol>
            <p className="text-muted-foreground mt-14 max-w-[44rem] leading-relaxed">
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

        <section className="px-4 pb-20 sm:px-6 sm:pb-28">
          <div
            className={cn(
              "bg-accent text-accent-foreground relative isolate mx-auto flex max-w-6xl flex-col items-start gap-6 overflow-hidden rounded-[1.75rem] px-6 py-14 sm:px-14 sm:py-20",
              styles.closing,
            )}
          >
            <div aria-hidden className={cn("absolute inset-0 -z-10", styles.closingRules)} />
            <h2 className="font-display max-w-[14ch] text-4xl leading-[1.02] font-bold tracking-[-0.04em] sm:text-6xl">
              Your site, your numbers.
            </h2>
            <p className="max-w-[34rem] text-lg leading-relaxed text-white/85">
              tally is free, open source and yours to run. Everything you need to set it up is on
              GitHub.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <a
                href={REPO}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "text-accent bg-white shadow-[0_8px_24px_-10px_rgb(6_15_60/0.6)] hover:bg-white/92 focus-visible:outline-white",
                )}
              >
                <GitHubMark className="size-4" />
                Get tally on GitHub
              </a>
              <a
                href={GUIDE}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "border-white/40 bg-transparent text-white shadow-none hover:bg-white/10 focus-visible:outline-white",
                )}
              >
                <BookOpenText aria-hidden />
                Read the setup guide
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-border bg-card border-t">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span>Free and open source under the MIT license.</span>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <a href={REPO} className="hover:text-accent">
              GitHub
            </a>
            <a href={GUIDE} className="hover:text-accent">
              Setup guide
            </a>
            <a href={PRIVACY} className="hover:text-accent">
              How tally handles data
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** Step numbers written the way tally counts: as tally marks. */
function StepMarks({ n }: { n: number }) {
  return (
    <span className="bg-accent text-accent-foreground grid h-11 w-14 place-items-center rounded-[0.75rem] shadow-[0_8px_20px_-10px_rgb(35_71_224/0.7)]">
      <svg viewBox="0 0 28 20" className="h-5 w-7" aria-hidden>
        {Array.from({ length: n }, (_, i) => {
          const x = 14 + (i - (n - 1) / 2) * 6;
          return (
            <line
              key={i}
              x1={x}
              x2={x}
              y1="2"
              y2="18"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    </span>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col">
      <StepMarks n={n} />
      <p className="font-display mt-6 text-xl font-semibold tracking-[-0.02em]">{title}</p>
      <div className="text-muted-foreground mt-2 text-[15px] leading-relaxed">{children}</div>
    </li>
  );
}
