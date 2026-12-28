"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileSearch2, Search } from "lucide-react";
import { ComingSoonButton } from "@/components/coming-soon-provider";
import { hero, siteConfig } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export function Hero() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/firms?q=${encodeURIComponent(q)}` : "/firms");
  }

  return (
    <section
      id="top"
      className="relative isolate overflow-hidden bg-navy text-white"
    >
      <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-40 right-[-10%] size-[36rem] rounded-full bg-brand-green/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-[-12rem] left-[-8%] size-[28rem] rounded-full bg-sky-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-10 lg:px-8 lg:py-24">
        <div className="space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200">
            <span className="size-1.5 rounded-full bg-[#34d399]" aria-hidden="true" />
            {siteConfig.tagline}
          </div>

          <h1 className="max-w-2xl text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl lg:text-[3.35rem]">
            Find the{" "}
            <span className="text-[#34d399]">Right Trading Firm</span> for Your
            Trading Style
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {hero.subheading}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/firms"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-green px-5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
            >
              {hero.primaryCta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <ComingSoonButton
              feature="Compare Programmes"
              variant="outline"
              size="lg"
              className="h-11 border-white/20 bg-white/5 px-5 text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
            >
              {hero.secondaryCta}
            </ComingSoonButton>
          </div>

          <form onSubmit={handleSearch} role="search" className="max-w-xl">
            <label htmlFor="hero-search" className="sr-only">
              Search trading firms or evaluation programmes
            </label>
            <div className="flex flex-col gap-2 rounded-xl border border-white/15 bg-white/[0.07] p-2 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={hero.searchPlaceholder}
                  className="h-10 border-0 bg-transparent pl-10 text-sm text-white placeholder:text-slate-400 focus-visible:border-transparent focus-visible:ring-0"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-navy transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
              >
                Search
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-brand-green" aria-hidden="true" />
              Independent platform
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-brand-green" aria-hidden="true" />
              Rules &amp; fees side by side
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-brand-green" aria-hidden="true" />
              Community-reported experiences
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-white/12 bg-navy-soft/90 p-5 shadow-2xl shadow-black/40 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-green/15 text-[#34d399]">
                  <FileSearch2 className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Programme comparison
                  </p>
                  <p className="text-xs text-slate-400">
                    Structure preview
                  </p>
                </div>
              </div>
              <Badge className="h-6 border border-white/15 bg-white/5 text-[0.7rem] font-medium text-slate-300">
                Illustrative preview
              </Badge>
            </div>

            <div className="mt-4 hidden grid-cols-[1.3fr_repeat(3,1fr)] gap-2 text-xs sm:grid">
              <span className="px-2 py-2 text-slate-400">Criteria</span>
              {hero.comparisonColumns.map((column) => (
                <span
                  key={column}
                  className="rounded-md bg-white/5 px-2 py-2 text-center font-medium text-slate-200"
                >
                  {column}
                </span>
              ))}
              {hero.comparisonRows.map((row) => (
                <React.Fragment key={row}>
                  <span className="px-2 py-3 text-slate-300">{row}</span>
                  {hero.comparisonColumns.map((column) => (
                    <span
                      key={`${row}-${column}`}
                      className="flex items-center justify-center rounded-md border border-white/5 bg-white/[0.02] py-3 text-slate-500"
                    >
                      —
                    </span>
                  ))}
                </React.Fragment>
              ))}
            </div>

            <ul className="mt-4 space-y-2.5 sm:hidden">
              {hero.comparisonRows.map((row) => (
                <li
                  key={row}
                  className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2.5 text-xs text-slate-300"
                >
                  <span>{row}</span>
                  <span className="tracking-widest text-slate-500">— — —</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-brand-green/20 bg-brand-green/[0.07] px-3.5 py-2.5 text-xs text-slate-300">
              <span>Compare rules, fees &amp; payout terms</span>
              <span className="font-semibold text-[#34d399]">Coming soon</span>
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-slate-400">
            Layout illustration only — no real firm data or ratings shown.
          </p>
        </div>
      </div>
    </section>
  );
}
