"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getFirmModelOffers } from "@/lib/compare-helpers";
import { formatAccountSize, formatDateValue, formatINR } from "@/lib/format";
import type { CompareDataset, ComparisonRow, ResolvedOffer } from "@/lib/compare-types";

function FirmLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt=""
      className="size-9 shrink-0 rounded-lg border border-slate-200 object-contain"
    />
  ) : (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy text-xs font-bold text-white">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

function RuleList({ offer }: { offer: ResolvedOffer }) {
  const items = [
    ["Profit target", offer.profitTarget],
    ["Daily drawdown", offer.dailyDrawdown],
    ["Maximum drawdown", offer.maximumDrawdown],
    ["Drawdown type", offer.drawdownTypeDetail ? `${offer.drawdownType} (${offer.drawdownTypeDetail})` : offer.drawdownType],
    ["Profit split", offer.profitSplit],
    ["Min trading days", offer.minimumTradingDays],
    ["Max trading days", offer.maximumTradingDays],
    ["Payout", offer.payoutFrequency],
    ["Fee refund", offer.feeRefund],
    ["Coupon", offer.coupon],
  ] as const;
  return (
    <dl className="mt-2 space-y-1.5 text-[11px]">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex items-start justify-between gap-3 border-b border-slate-100 pb-1.5 last:border-0"
        >
          <dt className="shrink-0 text-slate-500">{label}</dt>
          <dd className="text-right font-medium text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CompareSelectedDialog({
  open,
  onOpenChange,
  rows,
  dataset,
  modelLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rows: ComparisonRow[];
  dataset: CompareDataset;
  modelLabel: string;
}) {
  const gridClass =
    rows.length <= 1
      ? "grid-cols-1"
      : rows.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : rows.length === 3
          ? "grid-cols-1 md:grid-cols-3"
          : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-[min(92rem,96vw)] gap-0 overflow-y-auto p-5 sm:p-7">
        <DialogHeader className="gap-2 pr-8">
          <DialogTitle className="text-xl font-semibold text-slate-900">
            Compare Selected Firms
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            {modelLabel} · {rows.length} of 4 selected · All published account
            sizes and rules for the selected challenge model. Fees in INR.
          </DialogDescription>
        </DialogHeader>

        <div className={`mt-5 grid gap-4 ${gridClass}`}>
          {rows.map((row) => {
            const modelOffers = getFirmModelOffers(
              dataset,
              row.companyId,
              modelLabel
            );
            const programmes = new Map<string, ResolvedOffer>();
            for (const item of modelOffers) {
              const key = item.resolved.programmeName;
              if (!programmes.has(key)) programmes.set(key, item.resolved);
            }
            return (
              <section
                key={row.companyId}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start gap-3 border-b border-slate-200 pb-3">
                  <FirmLogo name={row.name} logoUrl={row.logoUrl} />
                  <div className="min-w-0">
                    <Link
                      href={`/firms/${row.slug}`}
                      onClick={() => onOpenChange(false)}
                      className="block truncate text-sm font-bold text-slate-900 hover:text-brand-green hover:underline"
                    >
                      {row.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {row.verificationStatus} · Verified{" "}
                      {formatDateValue(row.lastVerifiedAt)}
                    </p>
                  </div>
                </div>

                <h3 className="mt-3 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  Account Sizes &amp; Fees
                </h3>
                {modelOffers.length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-500">
                    No published {modelLabel} offers.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {modelOffers.map((item, idx) => (
                      <li
                        key={`${item.accountSize}-${item.resolved.programmeName}-${idx}`}
                        className="flex items-baseline justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                      >
                        <span className="font-medium text-slate-800">
                          {formatAccountSize(item.accountSize)}
                          {programmes.size > 1 && (
                            <span className="ml-1 text-[10px] text-slate-500">
                              · {item.resolved.programmeName}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-semibold text-slate-900">
                          {item.resolved.feeAmount !== null
                            ? formatINR(item.resolved.feeAmount)
                            : "Not disclosed"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {Array.from(programmes.values()).map((offer) => (
                  <div key={offer.programmeName} className="mt-4">
                    <h3 className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Rules — {offer.programmeName} ({offer.programmeType})
                    </h3>
                    <RuleList offer={offer} />
                  </div>
                ))}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-[11px]">
                  {row.sourceUrls.slice(0, 2).map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 truncate text-brand-green hover:underline"
                    >
                      Official source
                      <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                  <Link
                    href={`/firms/${row.slug}`}
                    onClick={() => onOpenChange(false)}
                    className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    Full profile
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
