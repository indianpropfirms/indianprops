import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  FileText,
  Scale,
  Tag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getFirmBySlug } from "@/lib/firms-queries";
import { queryDb } from "@/lib/db";
import {
  getPayoutProofsForCompanyPublic,
  getReviewStats,
  getReviewsForFirm,
} from "@/lib/reviews-queries";
import { getFirmReviewerSession, getReviewsSession } from "@/lib/reviews-auth";
import { RatingStars } from "@/components/reviews/rating-stars";
import { ReviewCard } from "@/components/reviews/review-card";
import type { ReviewCardData } from "@/components/reviews/review-card";
import { ReviewSubmissionSection } from "@/components/reviews/review-submission-section";
import { PayoutProofSubmission } from "@/components/reviews/payout-proof-submission";
import { ReviewSortSelect } from "@/components/reviews/review-sort-select";
import {
  displayOrNotDisclosed,
  formatAccountSize,
  formatBoolRule,
  formatDateValue,
  formatINR,
  formatPercent,
} from "@/lib/format";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${slug} — Rules, Fees & Details | IndianProps`,
    description:
      "Explore trading firm programmes, fees, rules, and sourced legal details on IndianProps.",
  };
}

export default function FirmProfilePage({
  params,
  searchParams,
}: { params: Params; searchParams: Promise<{ sort?: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="bg-slate-50 py-14 text-center text-sm text-slate-500">
          Loading firm profile...
        </div>
      }
    >
      <FirmProfileContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function FirmProfileContent({
  params,
  searchParams,
}: { params: Params; searchParams: Promise<{ sort?: string }> }) {
  await connection();
  const { slug } = await params;
  const sp = await searchParams;
  const sortBy = (sp.sort || "newest") as "newest" | "highest" | "lowest" | "helpful";
  const data = await getFirmBySlug(slug);
  if (!data) {
    notFound();
  }

  const { company, programmes, contacts, sources, metrics, coupons } = data;
  const [viewerSession, firmReviewer] = await Promise.all([
    getReviewsSession(),
    getFirmReviewerSession(),
  ]);

  const [profileDetails, payoutReports, userPayoutReports, reviewStats, allReviews] =
    await Promise.all([
      queryDb<{
        short_description: string | null;
        operating_countries: string | null;
        payment_methods: string | null;
        supported_platforms: string | null;
        support_availability: string | null;
        minimum_age: number | null;
        restricted_countries: string | null;
        terms_url: string | null;
        refund_policy: string | null;
        general_faq: string | null;
        contact_email: string | null;
        contact_phone: string | null;
        social_links: Record<string, string>;
      }>(
        `select short_description, operating_countries, payment_methods,
                supported_platforms, support_availability, minimum_age,
                restricted_countries, terms_url, refund_policy, general_faq,
                contact_email, contact_phone, social_links
         from public.firm_profile_details where company_id = $1`,
        [company.id]
      ),
      queryDb<{
        trader_display_name: string;
        account_size: string | number;
        programme_label: string | null;
        payout_amount: string | number;
        payout_date: string;
        processing_days: number | null;
        payment_method: string | null;
        status: string;
      }>(
        `select trader_display_name, account_size::text, programme_label,
                payout_amount::text, payout_date::text, processing_days,
                payment_method, status
         from public.firm_payout_reports
         where company_id = $1 and public_approval = 'Approved'
         order by payout_date desc
         limit 20`,
        [company.id]
      ),
      getPayoutProofsForCompanyPublic(company.id),
      getReviewStats(company.id),
      getReviewsForFirm(
        company.id,
        sortBy,
        viewerSession.authorized ? viewerSession.profileId : null
      ),
    ]);
  const details = profileDetails[0] ?? null;

  return (
    <div className="bg-slate-50 py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/firms"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Trading Firms Directory
        </Link>

        {/* Company Header */}
        <Card className="mt-5 border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              {company.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={company.logo_url}
                  alt={`${company.name} logo`}
                  className="size-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white object-contain"
                />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-navy text-lg font-bold text-white">
                  {company.brand_name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {company.name}
                </h1>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                    {company.business_model}
                  </Badge>
                  <Badge variant="outline" className="border-slate-200 text-slate-700">
                    Environment: {company.trading_environment}
                  </Badge>
                </div>
                {company.company_description && (
                  <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
                    {company.company_description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
              {company.official_website && (
                <a
                  href={company.official_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534]"
                >
                  Visit Official Website
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              )}
              <span className="text-xs text-slate-500">
                Last updated:{" "}
                {formatDateValue(company.last_verified_at ?? company.updated_at)}
              </span>
            </div>
          </div>
        </Card>

        {/* Firm Overview */}
        {(details?.short_description || details?.operating_countries || details?.payment_methods || details?.supported_platforms || details?.support_availability || details?.minimum_age || details?.restricted_countries) && (
          <Card className="mt-8 border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Firm Overview
            </h2>
            {details.short_description && (
              <p className="mb-4 text-sm leading-relaxed text-slate-600">
                {details.short_description}
              </p>
            )}
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              {details.operating_countries && (
                <div>
                  <dt className="text-xs text-slate-500">
                    Operating Countries
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.operating_countries}
                  </dd>
                </div>
              )}
              {details.payment_methods && (
                <div>
                  <dt className="text-xs text-slate-500">Payment Methods</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.payment_methods}
                  </dd>
                </div>
              )}
              {details.supported_platforms && (
                <div>
                  <dt className="text-xs text-slate-500">
                    Supported Platforms
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.supported_platforms}
                  </dd>
                </div>
              )}
              {details.support_availability && (
                <div>
                  <dt className="text-xs text-slate-500">
                    Support Availability
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.support_availability}
                  </dd>
                </div>
              )}
              {details.minimum_age !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Minimum Age</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.minimum_age} years
                  </dd>
                </div>
              )}
              {details.restricted_countries && (
                <div>
                  <dt className="text-xs text-slate-500">
                    Restricted Countries
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.restricted_countries}
                  </dd>
                </div>
              )}
              {details.contact_email && (
                <div>
                  <dt className="text-xs text-slate-500">Contact Email</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.contact_email}
                  </dd>
                </div>
              )}
              {details.contact_phone && (
                <div>
                  <dt className="text-xs text-slate-500">Contact Phone</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {details.contact_phone}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        )}

        {/* Legal & Business Details */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="border-slate-200 bg-white p-6 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Building2 className="size-5 text-brand-green" aria-hidden="true" />
              Legal & Business Details
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Legal Entity Name</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {displayOrNotDisclosed(company.legal_entity_name)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">CIN (Corporate ID)</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {displayOrNotDisclosed(company.cin)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">GSTIN</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {displayOrNotDisclosed(company.gstin)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Location</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {[company.city, company.state, company.country]
                    .filter(Boolean)
                    .join(", ") || "Not disclosed"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Claimed Founded Year</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {displayOrNotDisclosed(company.founded_year)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Legal Incorporation Date</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDateValue(company.incorporation_date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  Documented Operating Since
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDateValue(company.operating_since)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Registered Address</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {displayOrNotDisclosed(company.registered_address)}
                </dd>
              </div>
            </dl>
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <strong className="flex items-center gap-1.5 text-slate-900">
                <Scale className="size-3.5 text-slate-600" aria-hidden="true" />
                Regulatory Status:
              </strong>
              <p className="mt-1">
                {displayOrNotDisclosed(company.regulatory_status)} Presence of a
                CIN or GSTIN does not imply SEBI registration or approval.
              </p>
            </div>
          </Card>

          {/* Active Coupons & Contacts */}
          <div className="space-y-6">
            <Card className="border-slate-200 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Tag className="size-5 text-brand-green" aria-hidden="true" />
                Active Coupons
              </h2>
              {coupons.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No active coupons currently listed.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {coupons.map((cp) => (
                    <div
                      key={cp.id}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <code className="rounded bg-white px-2 py-0.5 font-mono text-sm font-bold text-emerald-900">
                          {cp.coupon_code}
                        </code>
                        <span className="text-xs font-semibold text-brand-green">
                          {cp.discount_type === "percent" && cp.discount_value
                            ? `${cp.discount_value}% OFF`
                            : cp.discount_type === "flat" && cp.discount_value
                              ? `${formatINR(cp.discount_value)} OFF`
                              : "Offer"}
                        </span>
                      </div>
                      {cp.description && (
                        <p className="mt-2 text-xs text-slate-700">{cp.description}</p>
                      )}
                      {cp.terms && (
                        <p className="mt-1 text-[11px] text-slate-500">{cp.terms}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Published Contacts
              </h2>
              {contacts.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Not disclosed</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {contacts.map((ct) => (
                    <li key={ct.id} className="flex flex-col">
                      <span className="font-medium text-slate-500">
                        {ct.label ?? ct.contact_type}
                      </span>
                      <span className="break-all text-slate-900">
                        {ct.contact_value}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>

        {/* Programmes & Side-by-Side Pricing Table */}
        <section className="mt-8">
          <h2 className="text-2xl font-bold text-slate-900">
            Programmes, Pricing & Rules
          </h2>
          <div className="mt-4 space-y-6">
            {programmes.map((prog) => (
              <Card key={prog.id} className="border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-semibold text-slate-900">
                        {prog.programme_name}
                      </h3>
                      <Badge className="bg-navy text-white">
                        {prog.programme_type}
                      </Badge>
                    </div>
                    {prog.description && (
                      <p className="mt-2 max-w-3xl text-sm text-slate-600">
                        {prog.description}
                      </p>
                    )}
                    {prog.instruments.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {prog.instruments.map((inst) => (
                          <Badge
                            key={inst.code}
                            variant="outline"
                            className="border-slate-200 text-xs text-slate-700"
                          >
                            {inst.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 sm:text-right">
                    <div>
                      Profit / Stipend Share:{" "}
                      <strong className="text-slate-900">
                        {prog.profit_share_min !== null &&
                        prog.profit_share_max !== null
                          ? prog.profit_share_min === prog.profit_share_max
                            ? `${prog.profit_share_max}%`
                            : `${prog.profit_share_min}%–${prog.profit_share_max}%`
                          : "Not disclosed"}
                      </strong>
                    </div>
                    <div className="mt-1">
                      Payout:{" "}
                      <strong className="text-slate-900">
                        {displayOrNotDisclosed(prog.payout_frequency)}
                      </strong>
                    </div>
                    <div className="mt-1">
                      Method:{" "}
                      <strong className="text-slate-900">
                        {displayOrNotDisclosed(prog.payout_method)}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Account Offers Pricing Table */}
                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-slate-800">
                    Account Sizes & Fees
                  </h4>
                  {prog.offers.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Tier-by-tier fees not disclosed in static public pricing.
                    </p>
                  ) : (
                    <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[520px] text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Account Size</th>
                            <th className="px-4 py-2.5 font-semibold">Fee</th>
                            <th className="px-4 py-2.5 font-semibold">Discounted Fee</th>
                            <th className="px-4 py-2.5 font-semibold">GST Included</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {prog.offers.map((offer) => (
                            <tr key={offer.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5 font-semibold text-slate-900">
                                {formatAccountSize(offer.account_size)}
                              </td>
                              <td className="px-4 py-2.5 text-slate-800">
                                {formatINR(offer.fee_amount)}
                              </td>
                              <td className="px-4 py-2.5 font-medium text-brand-green">
                                {offer.discounted_fee !== null
                                  ? formatINR(offer.discounted_fee)
                                  : "—"}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600">
                                {offer.fee_includes_gst === true
                                  ? "Yes (18% GST incl.)"
                                  : offer.fee_includes_gst === false
                                    ? "No"
                                    : "Not disclosed"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Challenge Phases */}
                {prog.phases.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-sm font-semibold text-slate-800">
                      Challenge Phases
                    </h4>
                    <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {prog.phases.map((ph) => (
                        <div
                          key={ph.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs"
                        >
                          <div className="font-semibold text-slate-900">
                            {ph.phase_name}
                          </div>
                          <dl className="mt-2 grid grid-cols-2 gap-2">
                            <div>
                              <dt className="text-slate-500">Profit Target</dt>
                              <dd className="font-medium text-slate-900">
                                {ph.profit_target !== null
                                  ? ph.profit_target_type === "points"
                                    ? `${ph.profit_target} pts`
                                    : `${ph.profit_target}%`
                                  : ph.profit_target_type === "none"
                                    ? "None"
                                    : "Not disclosed"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Daily Drawdown</dt>
                              <dd className="font-medium text-slate-900">
                                {formatPercent(ph.max_daily_drawdown)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Max Drawdown</dt>
                              <dd className="font-medium text-slate-900">
                                {formatPercent(ph.max_total_drawdown)}{" "}
                                {ph.drawdown_type ? `(${ph.drawdown_type})` : ""}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Min Trading Days</dt>
                              <dd className="font-medium text-slate-900">
                                {displayOrNotDisclosed(ph.min_trading_days)}
                              </dd>
                            </div>
                          </dl>
                          {ph.consistency_rule && (
                            <p className="mt-2 text-slate-600">
                              Consistency: {ph.consistency_rule}
                            </p>
                          )}
                          {ph.notes && (
                            <p className="mt-1 text-slate-500">{ph.notes}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Trading Rules */}
                {prog.rules && (
                  <div className="mt-6">
                    <h4 className="text-sm font-semibold text-slate-800">
                      Trading Rules & Payout Conditions
                    </h4>
                    <dl className="mt-2 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs sm:grid-cols-4">
                      <div>
                        <dt className="text-slate-500">News Trading</dt>
                        <dd className="font-medium text-slate-900">
                          {formatBoolRule(prog.rules.news_trading_allowed)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Overnight Holding</dt>
                        <dd className="font-medium text-slate-900">
                          {formatBoolRule(prog.rules.overnight_trading_allowed)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Weekend Holding</dt>
                        <dd className="font-medium text-slate-900">
                          {formatBoolRule(prog.rules.weekend_trading_allowed)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Copy / Algo Trading</dt>
                        <dd className="font-medium text-slate-900">
                          {formatBoolRule(prog.rules.copy_trading_allowed)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Drawdown Method</dt>
                        <dd className="font-medium text-slate-900">
                          {displayOrNotDisclosed(prog.rules.drawdown_method)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Payout Cycle (Days)</dt>
                        <dd className="font-medium text-slate-900">
                          {displayOrNotDisclosed(prog.rules.payout_cycle_days)}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Refund Policy</dt>
                        <dd className="font-medium text-slate-900">
                          {displayOrNotDisclosed(prog.rules.refund_policy)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>

        {/* Payout Reports */}
        {payoutReports.length > 0 && (
          <Card className="mt-8 border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Payout Reports
            </h2>
            <p className="mt-1 mb-4 text-xs text-slate-500">
              Trader names are shown as display names or initials for privacy.
              Payout reports are firm-submitted and not independently verified.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Trader
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Account Size
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Programme
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Payout
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Date
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payoutReports.map((p) => (
                    <tr key={p.trader_display_name + p.payout_date}>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {p.trader_display_name}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {formatINR(typeof p.account_size === "string" ? Number(p.account_size) : p.account_size)}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {p.programme_label ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {formatINR(typeof p.payout_amount === "string" ? Number(p.payout_amount) : p.payout_amount)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs">
                        {p.payout_date}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            p.status === "Processed"
                              ? "bg-emerald-50 text-emerald-800"
                              : p.status === "Pending"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-rose-50 text-rose-800"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* User-Submitted Payout Reports */}
        {userPayoutReports.length > 0 && (
          <Card className="mt-8 border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Trader-Submitted Payout Reports
            </h2>
            <p className="mt-1 mb-4 text-xs text-slate-500">
              Community-submitted payout reports with personal and payment details
              withheld. Screenshots remain private and are not publicly served.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">Trader</th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">Account Size</th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">Payout</th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">Date</th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userPayoutReports.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {p.display_name}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {formatINR(p.account_size)}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {formatINR(p.payout_amount)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs">
                        {p.payout_date}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                            User Submitted
                          </span>
                          {p.has_screenshot ? (
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                              Screenshot Submitted
                            </span>
                          ) : null}
                          {p.admin_verified ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                              Admin Verified
                            </span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Reviews & Ratings */}
        <section className="mt-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Reviews &amp; Ratings
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {reviewStats.total_reviews} trader review{
                  reviewStats.total_reviews !== 1 ? "s" : ""
                } submitted by the community.
              </p>
            </div>
            <Suspense fallback={<div className="text-xs text-slate-500">Sort by: Newest</div>}>
              <ReviewSortSelect defaultValue={sortBy} />
            </Suspense>
          </div>

          <div className="grid gap-6 lg:grid-cols-4">
            {/* Rating Summary */}
            <div className="lg:col-span-1">
              <Card className="p-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <RatingStars
                      rating={Math.round(reviewStats.average_rating ?? 0)}
                      size={32}
                    />
                  </div>
                  <div className="mb-2">
                    <span className="text-3xl font-bold text-slate-900">
                      {reviewStats.average_rating?.toFixed(1) ?? "—"}
                    </span>
                    <span className="ml-1 text-xs text-slate-500">
                      / 5
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {reviewStats.total_reviews} review{
                      reviewStats.total_reviews !== 1 ? "s" : ""
                    }
                  </p>
                </div>

                <div className="mt-6 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count =
                      reviewStats.rating_distribution[star.toString()] ?? 0;
                    const pct =
                      reviewStats.total_reviews > 0
                        ? Math.round((count / reviewStats.total_reviews) * 100)
                        : 0;
                    return (
                      <div
                        key={star}
                        className="flex items-center gap-2 text-xs"
                      >
                        <span className="w-8 text-right text-slate-500">
                          {star}
                        </span>
                        <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-green"
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                        <span className="w-8 text-right text-slate-600 font-medium">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Reviews List */}
            <div className="lg:col-span-3 space-y-4">
              {allReviews.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-sm text-slate-500">
                    No reviews yet. Be the first to share your experience.
                  </p>
                </Card>
              ) : (
                allReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review as ReviewCardData}
                    userId={viewerSession.authorized ? viewerSession.profileId : null}
                    firmUserId={firmReviewer?.firmUserId ?? null}
                  />
                ))
              )}
            </div>
          </div>
        </section>

        {/* Submit Review Form */}
        <section className="mt-12">
          <ReviewSubmissionSection companyId={company.id} slug={slug} />
        </section>

        {/* Trader Payout Proof Submission */}
        <section className="mt-8">
          <PayoutProofSubmission
            signedIn={viewerSession.authorized}
            callbackURL={`/firms/${slug}`}
            companyId={company.id}
            companyName={company.name}
            programmes={programmes.map((p) => ({
              id: p.id,
              programme_name: p.programme_name,
            }))}
          />
        </section>

        {/* Company Metrics & Sources */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">
              Reported Metrics
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Attribution is always shown; company-reported figures are not
              independently audited unless stated.
            </p>
            {metrics.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No public metrics recorded for this provider.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {metrics.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {m.metric_value} {m.metric_unit ?? ""}
                      </div>
                      <div className="text-slate-500 capitalize">
                        {m.metric_name.replace(/_/g, " ")}
                      </div>
                    </div>
                    <Badge variant="outline" className="border-slate-200 text-[11px]">
                      {m.attribution}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <FileText className="size-5 text-brand-green" aria-hidden="true" />
              Official Sources
            </h2>
            <ul className="mt-4 space-y-3 text-xs">
              {sources.map((s) => (
                <li
                  key={s.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {s.source_type}
                    </span>
                    <span className="text-slate-500">
                      Checked {formatDateValue(s.extracted_at)}
                    </span>
                  </div>
                  {s.source_title && (
                    <p className="mt-1 text-slate-700">{s.source_title}</p>
                  )}
                  <a
                    href={s.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 break-all text-brand-green hover:underline"
                  >
                    {s.source_url}
                    <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
