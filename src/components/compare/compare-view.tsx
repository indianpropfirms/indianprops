"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpDown,
  ExternalLink,
  FileText,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { CompareSelectedDialog } from "@/components/compare/compare-selected-dialog";
import { SourceDialog } from "@/components/compare/source-dialog";
import { TooltipHint } from "@/components/compare/tooltip-hint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NO_OFFER,
  buildComparisonRows,
  getDefaultSize,
  getModelSizes,
  getModelTabs,
} from "@/lib/compare-helpers";
import { formatAccountSize, formatDateValue, formatINR } from "@/lib/format";
import type {
  CompareDataset,
  ComparisonRow,
  ResolvedOffer,
} from "@/lib/compare-types";

type SortKey =
  | "default"
  | "fee"
  | "profitSplit"
  | "dailyDrawdown"
  | "maximumDrawdown";

const MAX_COMPARE = 4;

const TERMS = {
  profitTarget: "Profit target required to pass the evaluation stage. Multi-phase challenges list each phase separately.",
  dailyDrawdown: "Maximum loss allowed in a single trading day, usually expressed as a percentage of the starting or peak balance.",
  maximumDrawdown: "Overall loss limit before the account is breached. May be static or trailing depending on the programme.",
  drawdownType: "Static limits use a fixed balance base. Trailing limits move with equity or peak balance. Other denotes a provider-specific method.",
  profitSplit: "Trader's share of profits, as disclosed by the provider. Ranges reflect tiered or payout-cycle terms.",
  minDays: "Minimum number of active trading days required before an assessment can be completed.",
  maxDays: "Maximum assessment window or time limit, where disclosed by the provider.",
  payout: "Published payout cycle or requested withdrawal frequency. Actual processing depends on the provider.",
  feeRefund: "Provider's published fee refund policy, if any. Undisclosed means no policy is published in our sourced records.",
  coupon: "Only coupons with Active status and confirmed validity are shown as active. Expired or unverified codes are labelled as such.",
} as const;

function FirmLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt=""
      className="size-9 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
    />
  ) : (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy text-xs font-bold text-white">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

function StackedCells({
  row,
  render,
}: {
  row: ComparisonRow;
  render: (match: ResolvedOffer, index: number) => React.ReactNode;
}) {
  if (row.matches.length === 0) {
    return <span className="text-slate-300">{NO_OFFER}</span>;
  }
  if (row.matches.length === 1) {
    return <>{render(row.matches[0], 0)}</>;
  }
  return (
    <div className="space-y-2.5">
      {row.matches.map((match, index) => (
        <div
          key={`${match.programmeName}-${index}`}
          className={index > 0 ? "border-t border-slate-100 pt-2.5" : ""}
        >
          <div className="mb-1 text-[10px] font-semibold text-slate-500">
            {match.programmeName}
          </div>
          {render(match, index)}
        </div>
      ))}
    </div>
  );
}

function MatchText({
  value,
  detail,
}: {
  value: string;
  detail?: string | null;
}) {
  return (
    <span
      title={detail ?? undefined}
      className={
        value === "Not disclosed"
          ? "text-slate-400"
          : "font-medium text-slate-900"
      }
    >
      {value}
    </span>
  );
}

function sortRows(
  rows: ComparisonRow[],
  sortBy: SortKey
): ComparisonRow[] {
  if (sortBy === "default") return rows;
  const key =
    sortBy === "fee"
      ? "sortFee"
      : sortBy === "profitSplit"
        ? "sortProfitShare"
        : sortBy === "dailyDrawdown"
          ? "sortDailyDrawdown"
          : "sortMaximumDrawdown";
  const direction = sortBy === "profitSplit" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === null && bv === null) return a.name.localeCompare(b.name);
    if (av === null) return 1;
    if (bv === null) return -1;
    if (av !== bv) return (av - bv) * direction;
    return a.name.localeCompare(b.name);
  });
}

export function CompareView({ dataset }: { dataset: CompareDataset }) {
  const modelTabs = React.useMemo(() => getModelTabs(dataset), [dataset]);
  const [modelKey, setModelKey] = React.useState(
    () => modelTabs[0]?.key ?? "1-Step"
  );
  const [accountSize, setAccountSize] = React.useState<number | null>(() =>
    getDefaultSize(dataset, modelTabs[0]?.key ?? "1-Step")
  );
  const [query, setQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<SortKey>("default");
  const [selectedSlugs, setSelectedSlugs] = React.useState<string[]>([]);
  const [sourceRow, setSourceRow] = React.useState<ComparisonRow | null>(null);
  const [compareOpen, setCompareOpen] = React.useState(false);

  const availableSizes = React.useMemo(
    () => getModelSizes(dataset, modelKey),
    [dataset, modelKey]
  );
  const effectiveSize =
    accountSize !== null && availableSizes.includes(accountSize)
      ? accountSize
      : (getDefaultSize(dataset, modelKey) ?? availableSizes[0] ?? null);

  const activeTab = modelTabs.find((t) => t.key === modelKey);

  function handleModelChange(nextKey: string) {
    const sizes = getModelSizes(dataset, nextKey);
    const keep = accountSize !== null && sizes.includes(accountSize);
    setModelKey(nextKey);
    setAccountSize(
      keep ? accountSize : (getDefaultSize(dataset, nextKey) ?? sizes[0] ?? null)
    );
  }

  const allRows = React.useMemo(
    () => buildComparisonRows(dataset, modelKey, effectiveSize),
    [dataset, modelKey, effectiveSize]
  );

  const visibleRows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? allRows.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.brandName.toLowerCase().includes(q) ||
            r.slug.toLowerCase().includes(q)
        )
      : allRows;
    return sortRows(filtered, sortBy);
  }, [allRows, query, sortBy]);

  const selectedRows = React.useMemo(
    () =>
      selectedSlugs
        .map((slug) => allRows.find((r) => r.slug === slug))
        .filter((r): r is ComparisonRow => Boolean(r)),
    [allRows, selectedSlugs]
  );

  function toggleSelection(slug: string) {
    setSelectedSlugs((current) => {
      if (current.includes(slug)) {
        return current.filter((s) => s !== slug);
      }
      if (current.length >= MAX_COMPARE) return current;
      return [...current, slug];
    });
  }

  const matchingOffersCount = allRows.reduce(
    (sum, row) => sum + row.matches.length,
    0
  );

  return (
    <div className="bg-slate-50 py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <span className="size-1.5 rounded-full bg-brand-green" />
              Live PostgreSQL Data · All figures in INR
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Compare Indian Prop Firms
            </h1>
            <p className="mt-2 text-base text-slate-600">
              Compare challenge fees, trading rules and profit splits across
              Indian prop firms.
            </p>
          </div>
          <p className="text-xs text-slate-500 lg:max-w-xs lg:text-right">
            Data is company-reported or information sourced from official
            pages. Listing does not imply SEBI registration or endorsement.{" "}
            <Link
              href="/risk-disclosure"
              className="font-medium text-brand-green hover:underline"
            >
              Risk disclosure
            </Link>
          </p>
        </div>

        {/* First navigation row: challenge model */}
        <section
          aria-label="Challenge model"
          className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              1. Challenge model
            </h2>
            {activeTab && (
              <span className="text-[11px] text-slate-500">
                {activeTab.programmeTypes.length} programme
                {activeTab.programmeTypes.length === 1 ? "" : "s"} in this group
                {activeTab.key === "Other" &&
                activeTab.programmeTypes.length > 0
                  ? `: ${activeTab.programmeTypes.join(", ")}`
                  : ""}
              </span>
            )}
          </div>
          <div
            role="group"
            aria-label="Select challenge model"
            className="mt-3 flex flex-wrap gap-2"
          >
            {modelTabs.map((tab) => {
              const selected = tab.key === modelKey;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleModelChange(tab.key)}
                  className={
                    selected
                      ? "rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                      : "rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Second navigation row: account capital */}
        <section
          aria-label="Account capital"
          className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              2. Account capital
            </h2>
            <span className="text-[11px] text-slate-500">
              Indian Rupee account sizes from live offers
              {effectiveSize !== null
                ? ` · Showing ${formatAccountSize(effectiveSize)}`
                : ""}
            </span>
          </div>
          <div
            role="group"
            aria-label="Select account capital"
            className="mt-3 flex flex-wrap gap-2"
          >
            {availableSizes.length === 0 ? (
              <span className="text-sm text-slate-500">
                No published account sizes for this model.
              </span>
            ) : (
              availableSizes.map((size) => {
                const selected = size === effectiveSize;
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setAccountSize(size)}
                    className={
                      selected
                        ? "rounded-lg bg-brand-green px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                        : "rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                    }
                  >
                    {formatAccountSize(size)}
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Toolbar: search, sorting, compare selected */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="compare-search" className="sr-only">
                Search firms by name
              </label>
              <Input
                id="compare-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search firms by name..."
                className="h-10 border-slate-200 bg-white pl-9 text-sm"
              />
            </div>
            <div className="relative flex items-center">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 size-4 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="compare-sort" className="sr-only">
                Sort comparison
              </label>
              <select
                id="compare-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pr-8 pl-9 text-sm font-medium text-slate-700 outline-none focus-visible:border-brand-green focus-visible:ring-2 focus-visible:ring-brand-green/30 sm:w-auto"
              >
                <option value="default">Default order</option>
                <option value="fee">Lowest challenge fee</option>
                <option value="profitSplit">Highest profit split</option>
                <option value="dailyDrawdown">Lowest daily drawdown %</option>
                <option value="maximumDrawdown">Lowest maximum drawdown %</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">
              <strong className="font-semibold text-slate-900">
                {visibleRows.length}
              </strong>{" "}
              firms ·{" "}
              <strong className="font-semibold text-slate-900">
                {matchingOffersCount}
              </strong>{" "}
              matching offers
            </span>
            <Button
              type="button"
              onClick={() => setCompareOpen(true)}
              disabled={selectedRows.length === 0}
              className="h-10 bg-navy px-4 text-sm font-semibold text-white hover:bg-[#0f1c33]"
            >
              <SlidersHorizontal className="mr-1.5 size-4" aria-hidden="true" />
              Compare Selected ({selectedRows.length}/{MAX_COMPARE})
            </Button>
          </div>
        </div>

        <p className="mt-2 text-[11px] text-slate-500">
          Select up to {MAX_COMPARE} firms using the checkboxes to open a
          focused side-by-side view with all available fees and rules.
        </p>

        {/* Empty states */}
        {dataset.companies.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-medium text-slate-800">
              No active firms are currently listed.
            </p>
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-medium text-slate-800">
              No firms match &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-green hover:underline"
            >
              <X className="size-4" aria-hidden="true" />
              Clear search
            </button>
          </div>
        ) : (
          /* Main comparison table */
          <div className="mt-4 max-h-[74vh] overflow-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[1520px] border-collapse text-left text-xs">
              <caption className="sr-only">
                Comparison of {modelKey} {effectiveSize ? formatAccountSize(effectiveSize) : ""}{" "}
                offers and trading rules across Indian prop firms
              </caption>
              <thead className="sticky top-0 z-20">
                <tr className="bg-slate-50">
                  <th
                    scope="col"
                    className="sticky left-0 z-30 w-[240px] min-w-[220px] border-r border-b border-slate-200 bg-slate-50 px-4 py-3 align-bottom font-semibold text-slate-700"
                  >
                    Prop Firm
                  </th>
                  <Th label="Challenge Fee" tooltip="One-time fee for the selected programme and account size, in INR. 'incl. GST' is shown when disclosed." />
                  <Th label="Profit Target" tooltip={TERMS.profitTarget} />
                  <Th label="Daily Drawdown" tooltip={TERMS.dailyDrawdown} />
                  <Th label="Maximum Drawdown" tooltip={TERMS.maximumDrawdown} />
                  <Th label="Drawdown Type" tooltip={TERMS.drawdownType} />
                  <Th label="Profit Split" tooltip={TERMS.profitSplit} />
                  <Th label="Minimum Trading Days" tooltip={TERMS.minDays} />
                  <Th label="Maximum Trading Days" tooltip={TERMS.maxDays} />
                  <Th label="Payout Frequency" tooltip={TERMS.payout} />
                  <Th label="Fee Refund" tooltip={TERMS.feeRefund} />
                  <Th label="Coupon" tooltip={TERMS.coupon} align="right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((row) => {
                  const selected = selectedSlugs.includes(row.slug);
                  const selectionFull =
                    !selected && selectedSlugs.length >= MAX_COMPARE;
                  const programmeNames = Array.from(
                    new Set(row.matches.map((m) => m.programmeName))
                  );
                  return (
                    <tr
                      key={row.companyId}
                      className="group transition-colors hover:bg-slate-50/70"
                    >
                      <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-3 align-top group-hover:bg-slate-50">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={selected}
                            disabled={selectionFull}
                            onChange={() => toggleSelection(row.slug)}
                            aria-label={`Select ${row.name} for side-by-side comparison`}
                            className="mt-1 size-4 shrink-0 rounded border-slate-300 accent-brand-green disabled:cursor-not-allowed disabled:opacity-40"
                          />
                          <FirmLogo name={row.name} logoUrl={row.logoUrl} />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/firms/${row.slug}`}
                              className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-green hover:underline"
                            >
                              {row.name}
                            </Link>
                            {programmeNames.length > 0 && (
                              <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500">
                                {programmeNames.join(" · ")}
                              </p>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] text-slate-500">
                                {row.verificationStatus}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSourceRow(row)}
                                aria-label={`View sources and verification for ${row.name}`}
                                title={[
                                  `Source URL: ${row.sourceUrls[0] ?? "Not disclosed"}`,
                                  `Last verified: ${formatDateValue(row.lastVerifiedAt)}`,
                                  `Verification status: ${row.verificationStatus}`,
                                ].join("\n")}
                                className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium text-brand-green hover:bg-brand-green-soft focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-green"
                              >
                                <FileText className="size-3" aria-hidden="true" />
                                Sources
                              </button>
                              {row.hasConflict && (
                                <span
                                  title={row.conflictNotes ?? "Conflicting official information"}
                                  className="inline-flex items-center text-amber-600"
                                  aria-label="Conflicting official information recorded"
                                >
                                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <div className="flex items-center gap-1.5">
                              <span
                                className={
                                  m.feeAmount !== null
                                    ? "text-sm font-bold text-slate-900"
                                    : "text-slate-400"
                                }
                              >
                                {m.feeAmount !== null
                                  ? formatINR(m.feeAmount)
                                  : "Not disclosed"}
                              </span>
                              {m.feeIncludesGst === true && (
                                <span className="text-[10px] text-slate-500">
                                  incl. GST
                                </span>
                              )}
                              {m.offerSourceUrl && (
                                <a
                                  href={m.offerSourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Official fee source for ${row.name}`}
                                  title={m.offerSourceUrl}
                                  className="text-slate-400 hover:text-brand-green"
                                >
                                  <ExternalLink
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                </a>
                              )}
                            </div>
                          )}
                        />
                      </td>

                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.profitTarget} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.dailyDrawdown} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.maximumDrawdown} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText
                              value={m.drawdownType}
                              detail={m.drawdownTypeDetail}
                            />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.profitSplit} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.minimumTradingDays} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.maximumTradingDays} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.payoutFrequency} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <MatchText value={m.feeRefund} />
                          )}
                        />
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <StackedCells
                          row={row}
                          render={(m) => (
                            <span
                              title={m.couponNote ?? undefined}
                              className={
                                m.coupon === NO_OFFER
                                  ? "text-slate-300"
                                  : ["Expired", "Unverified", "Disabled"].includes(
                                        m.coupon
                                      )
                                    ? "font-medium text-amber-700"
                                    : "font-semibold text-brand-green"
                              }
                            >
                              {m.coupon}
                            </span>
                          )}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
          <p>
            <strong className="font-semibold text-slate-700">—</strong> = firm
            has no matching offer for the selected model and capital ·{" "}
            <strong className="font-semibold text-slate-700">
              Not disclosed
            </strong>{" "}
            = rule not published in sourced records · Last checked:{" "}
            {formatDateValue(
              dataset.companies
                .map((c) => c.last_verified_at)
                .filter((v): v is string => Boolean(v))
                .sort()
                .at(-1) ?? null
            )}
          </p>
          <Link
            href="/firms"
            className="font-medium text-brand-green hover:underline"
          >
            Browse full firm directory
          </Link>
        </div>

        <SourceDialog row={sourceRow} onClose={() => setSourceRow(null)} />
        <CompareSelectedDialog
          open={compareOpen}
          onOpenChange={setCompareOpen}
          rows={selectedRows}
          dataset={dataset}
          modelLabel={modelKey}
        />
      </div>
    </div>
  );
}

function Th({
  label,
  tooltip,
  align,
}: {
  label: string;
  tooltip: string;
  align?: "center" | "right";
}) {
  return (
    <th
      scope="col"
      className="border-r border-b border-slate-200 bg-slate-50 px-3 py-3 align-bottom font-semibold text-slate-700 whitespace-nowrap last:border-r-0"
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <TooltipHint label={`About ${label}`} text={tooltip} align={align} />
      </span>
    </th>
  );
}
