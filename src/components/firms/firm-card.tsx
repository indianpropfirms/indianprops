import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { FirmDirectoryItem } from "@/lib/firms-queries";
import {
  formatAccountSize,
  formatDateValue,
  formatINR,
} from "@/lib/format";

function getVerificationBadgeClass(status: string) {
  switch (status) {
    case "Verified":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "Partially verified":
      return "border-sky-200 bg-sky-50 text-sky-800";
    case "Information sourced":
      return "border-slate-200 bg-slate-100 text-slate-700";
    case "Under review":
      return "border-amber-200 bg-amber-50 text-amber-800";
    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

export function FirmCard({ firm }: { firm: FirmDirectoryItem }) {
  const profitShareText =
    firm.profit_share_min !== null && firm.profit_share_max !== null
      ? firm.profit_share_min === firm.profit_share_max
        ? `${firm.profit_share_max}%`
        : `${firm.profit_share_min}%–${firm.profit_share_max}%`
      : firm.profit_share_max !== null
        ? `Up to ${firm.profit_share_max}%`
        : "Not disclosed";

  const sizeSummary =
    firm.account_sizes.length > 0
      ? firm.account_sizes.slice(0, 5).map(formatAccountSize).join(", ") +
        (firm.account_sizes.length > 5 ? ` +${firm.account_sizes.length - 5}` : "")
      : "Not disclosed";

  return (
    <Card className="flex flex-col justify-between border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {firm.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={firm.logo_url}
                alt={`${firm.name} logo`}
                className="size-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white object-contain"
              />
            ) : (
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-navy text-sm font-bold text-white">
                {firm.brand_name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                <Link
                  href={`/firms/${firm.slug}`}
                  className="hover:text-brand-green focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                >
                  {firm.name}
                </Link>
              </h2>
              <p className="text-xs text-slate-500">
                {[firm.city, firm.state].filter(Boolean).join(", ") || "India"}
              </p>
            </div>
          </div>

          <Badge
            variant="outline"
            className={getVerificationBadgeClass(firm.verification_status)}
          >
            {firm.verification_status === "Verified" ? (
              <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
            ) : (
              <ShieldAlert className="mr-1 size-3" aria-hidden="true" />
            )}
            {firm.verification_status}
          </Badge>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="bg-slate-100 text-slate-700">
            {firm.business_model}
          </Badge>
          <Badge variant="outline" className="border-slate-200 text-slate-600">
            Env: {firm.trading_environment}
          </Badge>
          {firm.programme_types.map((pt) => (
            <Badge
              key={pt}
              variant="outline"
              className="border-emerald-200/80 bg-emerald-50/60 text-emerald-800"
            >
              {pt}
            </Badge>
          ))}
        </div>

        {firm.company_description && (
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
            {firm.company_description}
          </p>
        )}

        {firm.has_conflict && (
          <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-xs text-amber-900">
            <AlertTriangle className="size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            <span>Discrepancy / manual review note recorded</span>
          </div>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs">
          <div>
            <dt className="text-slate-500">Starting Fee</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {firm.min_fee !== null ? formatINR(firm.min_fee) : "Not disclosed"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Max Advertised Size</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {firm.max_account_size !== null
                ? formatAccountSize(firm.max_account_size)
                : "Not disclosed"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Profit / Stipend Share</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{profitShareText}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Available Sizes</dt>
            <dd className="mt-0.5 truncate font-medium text-slate-700" title={sizeSummary}>
              {sizeSummary}
            </dd>
          </div>
        </dl>

        {firm.active_coupon_code && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-emerald-900">
              <Tag className="size-3.5 text-brand-green" aria-hidden="true" />
              Code: <code className="font-mono font-bold">{firm.active_coupon_code}</code>
            </span>
            {firm.active_coupon_discount && (
              <span className="font-semibold text-brand-green">
                {firm.active_coupon_discount}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span>
          Verified: {formatDateValue(firm.last_verified_at ?? firm.updated_at)}
        </span>
        <div className="flex items-center gap-3">
          {firm.official_website && (
            <a
              href={firm.official_website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800"
            >
              Site <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          )}
          <Link
            href={`/firms/${firm.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-brand-green hover:underline"
          >
            View Profile <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
