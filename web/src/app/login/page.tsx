import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Logo, TallyMark } from "@/components/logo";
import { isSignedIn } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (await isSignedIn()) redirect("/sites");
  const { next } = await searchParams;
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* The cobalt side: what this place is, on wide screens only. */}
      <aside className="bg-accent text-accent-foreground relative isolate hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] bg-[size:100%_32px]"
        />
        <div
          aria-hidden
          className="absolute -right-24 -bottom-32 -z-10 size-[30rem] rounded-full bg-[#4f6ff0] opacity-60 blur-3xl"
        />
        <div className="font-display flex items-center gap-2 text-xl font-bold tracking-[-0.03em]">
          <TallyMark inverted />
          tally
        </div>
        <div>
          <p className="font-display max-w-[14ch] text-5xl leading-[1.02] font-bold tracking-[-0.035em] text-balance">
            Your sites, counted quietly.
          </p>
          <p className="mt-5 max-w-sm text-[17px] leading-relaxed text-white/80">
            Visitors, pages and sources for every site you run, without cookies or anything that
            identifies a person.
          </p>
        </div>
      </aside>

      <main className="relative isolate flex flex-col items-center justify-center px-4 py-12">
        <div
          aria-hidden
          className="ruled absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_50%,#000,transparent)]"
        />
        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="flex justify-center lg:hidden">
            <Logo />
          </div>
          <LoginForm next={typeof next === "string" ? next : "/sites"} />
        </div>
      </main>
    </div>
  );
}
