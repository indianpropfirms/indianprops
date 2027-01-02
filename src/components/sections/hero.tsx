"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileSearch2, Search } from "lucide-react";
import { hero, siteConfig } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { LandingData } from "@/lib/landing-queries";

function HeroStats({ stats }: { stats: LandingData["stats"] }) {
  const entries = [
    { label: "Firms listed", value: stats.firms },
    { label: "Programmes tracked", value: stats.programmes },
    { label: "Account offers priced", value: stats.offers },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2">
      {entries.map((entry) => (
        <div
          key={entry.label}
          className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-center"
        >
          <dd className="text-xl font-bold text-white">{entry.value}</dd>
          <dt className="mt-0.5 text-[10px] leading-tight text-slate-400">
            {entry.label}
          </dt>
        </div>
      ))}
    </dl>
  );
}

function HeroFirmStrip({ firms }: { firms: LandingData["firms"] }) {
  if (firms.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
        Research firms already covered
      </p>
      <ul className="flex flex-wrap gap-2">
        {firms.map((firm) => (
          <li key={firm.id}>
            <Link
              href={`/firms/${firm.slug}`}
              className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-3 pl-1 transition-colors hover:border-brand-green/40 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
            >
              {firm.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={firm.logo_url}
                  alt={`${firm.name} logo`}
                  width={24}
                  height={24}
                  className="size-6 rounded-full border border-white/10 bg-white object-contain"
                />
              ) : (
                <span className="grid size-6 place-items-center rounded-full bg-navy-soft text-[9px] font-bold text-white">
                  {firm.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="text-xs font-medium text-slate-200 group-hover:text-white">
                {firm.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Hero({ landing }: { landing: LandingData }) {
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
            <Link
              href="/compare"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
            >
              {hero.secondaryCta}
            </Link>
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
              Rules & fees side by side
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1 rounded-full bg-brand-green" aria-hidden="true" />
              Community-reported experiences
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="space-y-5 rounded-2xl border border-white/12 bg-navy-soft/90 p-5 shadow-2xl shadow-black/40 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-green/15 text-[#34d399]">
                  <FileSearch2 className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    Live directory snapshot
                  </p>
                  <p className="text-xs text-slate-400">
                    Sourced from official firm disclosures
                  </p>
                </div>
              </div>
              <Badge className="h-6 border border-brand-green/25 bg-brand-green/10 text-[0.7rem] font-medium text-[#4ade80]">
                Updated regularly
              </Badge>
            </div>

            <HeroStats stats={landing.stats} />
            <HeroFirmStrip firms={landing.firms} />

            <Link
              href="/compare"
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#4ade80]/40 bg-brand-green px-4 py-4 text-left shadow-lg shadow-brand-green/20 transition-all hover:-translate-y-0.5 hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80] sm:px-5"
            >
              <div className="min-w-0">
                <p className="text-base font-bold text-white sm:text-lg">
                  Compare all prop firms in one place
                </p>
                <p className="mt-1 text-xs font-medium text-emerald-100 sm:text-sm">
                  See fees, rules, profit split & active coupons side by side.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 text-sm font-bold text-brand-green transition-colors group-hover:bg-emerald-50">
                Open Compare
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <p className="mt-3 text-center text-xs text-slate-400">
            Company-reported figures from official disclosures. Listing does
            not imply endorsement.
          </p>
        </div>
      </div>
    </section>
  );
}
