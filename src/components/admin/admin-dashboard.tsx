"use client";

import * as React from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  History,
  Layers,
  Tag,
} from "lucide-react";
import {
  addProgrammeAction,
  addSourceAction,
  updateProgrammeRulesAction,
  upsertAccountOfferAction,
  upsertCompanyAction,
  upsertCouponAction,
  upsertMetricAction,
} from "@/app/(site)/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateValue } from "@/lib/format";

type AdminCompany = {
  id: string;
  name: string;
  slug: string;
  brand_name: string;
  legal_entity_name: string | null;
  official_website: string | null;
  business_model: string;
  trading_environment: string;
  verification_status: string;
  has_conflict: boolean;
  conflict_notes: string | null;
  cin: string | null;
  gstin: string | null;
};

type AdminProgramme = {
  id: string;
  company_id: string;
  company_name: string;
  programme_name: string;
  programme_type: string;
};

type AdminImportLog = {
  id: string;
  import_name: string;
  status: string;
  companies_processed: number;
  programmes_processed: number;
  offers_processed: number;
  coupons_processed: number;
  metrics_processed: number;
  started_at: string;
};

type AdminHistoryItem = {
  id: string;
  entity_type: string;
  field_name: string;
  changed_by: string | null;
  change_reason: string | null;
  created_at: string;
};

export function AdminDashboard({
  adminEmail,
  companies,
  programmes,
  importLogs,
  history,
}: {
  adminEmail: string;
  companies: AdminCompany[];
  programmes: AdminProgramme[];
  importLogs: AdminImportLog[];
  history: AdminHistoryItem[];
}) {
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [selectedCompany, setSelectedCompany] =
    React.useState<AdminCompany | null>(companies[0] ?? null);

  const runAction = async (
    label: string,
    fn: (fd: FormData) => Promise<void>,
    fd: FormData
  ) => {
    setStatusMsg(null);
    try {
      await fn(fd);
      setStatusMsg(`${label} saved successfully.`);
    } catch (err) {
      setStatusMsg(
        `Error: ${err instanceof Error ? err.message : "Operation failed."}`
      );
    }
  };

  const selectClass =
    "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            IndianProps Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong className="text-slate-900">{adminEmail}</strong>
          </p>
        </div>
        {statusMsg && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="size-4 text-brand-green" aria-hidden="true" />
            {statusMsg}
          </div>
        )}
      </div>

      {/* Companies Overview & Verification / Conflict Management */}
      <Card className="border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Building2 className="size-5 text-brand-green" aria-hidden="true" />
          Companies ({companies.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            {companies.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCompany(c)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition-colors ${
                  selectedCompany?.id === c.id
                    ? "border-brand-green bg-emerald-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div>
                  <div className="font-semibold text-slate-900">{c.name}</div>
                  <div className="text-slate-500">
                    {c.business_model} · {c.slug}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {c.has_conflict && (
                    <AlertTriangle
                      className="size-4 text-amber-600"
                      aria-label="Conflict flagged"
                    />
                  )}
                  <Badge variant="outline" className="text-[11px]">
                    {c.verification_status}
                  </Badge>
                </div>
              </button>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedCompany(null)}
              className="mt-2"
            >
              + Add New Company
            </Button>
          </div>

          <form
            key={selectedCompany?.id ?? "new"}
            action={(fd) => runAction("Company", upsertCompanyAction, fd)}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs"
          >
            <h3 className="font-semibold text-slate-900">
              {selectedCompany ? `Edit ${selectedCompany.name}` : "Add New Company"}
            </h3>
            {selectedCompany && (
              <input type="hidden" name="id" value={selectedCompany.id} />
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                name="name"
                required
                defaultValue={selectedCompany?.name ?? ""}
                placeholder="Company Name"
                className="h-9 bg-white text-xs"
              />
              <Input
                name="slug"
                required
                defaultValue={selectedCompany?.slug ?? ""}
                placeholder="slug (e.g. propatrade)"
                className="h-9 bg-white text-xs"
              />
              <Input
                name="brand_name"
                defaultValue={selectedCompany?.brand_name ?? ""}
                placeholder="Brand Name"
                className="h-9 bg-white text-xs"
              />
              <Input
                name="legal_entity_name"
                defaultValue={selectedCompany?.legal_entity_name ?? ""}
                placeholder="Legal Entity Name"
                className="h-9 bg-white text-xs"
              />
              <Input
                name="cin"
                defaultValue={selectedCompany?.cin ?? ""}
                placeholder="CIN"
                className="h-9 bg-white text-xs"
              />
              <Input
                name="gstin"
                defaultValue={selectedCompany?.gstin ?? ""}
                placeholder="GSTIN"
                className="h-9 bg-white text-xs"
              />
              <Input
                name="official_website"
                defaultValue={selectedCompany?.official_website ?? ""}
                placeholder="https://..."
                className="h-9 bg-white text-xs sm:col-span-2"
              />
              <select
                name="business_model"
                defaultValue={
                  selectedCompany?.business_model ?? "Simulated trading evaluation"
                }
                className={selectClass}
              >
                <option value="Simulated trading evaluation">
                  Simulated trading evaluation
                </option>
                <option value="Research-based evaluation lab">
                  Research-based evaluation lab
                </option>
                <option value="Funded trader programme">
                  Funded trader programme
                </option>
                <option value="Traditional proprietary trading">
                  Traditional proprietary trading
                </option>
                <option value="Simulated evaluation with performance rewards">
                  Simulated evaluation with performance rewards
                </option>
                <option value="Other">Other</option>
              </select>
              <select
                name="trading_environment"
                defaultValue={selectedCompany?.trading_environment ?? "Simulated"}
                className={selectClass}
              >
                <option value="Simulated">Simulated</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Live">Live</option>
                <option value="Unknown">Unknown</option>
              </select>
              <select
                name="verification_status"
                defaultValue={selectedCompany?.verification_status ?? "Unverified"}
                className={selectClass}
              >
                <option value="Unverified">Unverified</option>
                <option value="Information sourced">Information sourced</option>
                <option value="Partially verified">Partially verified</option>
                <option value="Verified">Verified</option>
                <option value="Under review">Under review</option>
              </select>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  name="has_conflict"
                  defaultChecked={selectedCompany?.has_conflict ?? false}
                />
                Flag Conflicting Information
              </label>
            </div>
            <textarea
              name="conflict_notes"
              defaultValue={selectedCompany?.conflict_notes ?? ""}
              placeholder="Conflict / manual review notes..."
              rows={2}
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
            />
            <textarea
              name="company_description"
              defaultValue=""
              placeholder="Updated company description (optional)..."
              rows={2}
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
            />
            <Button
              type="submit"
              className="bg-brand-green text-xs font-semibold text-white hover:bg-[#166534]"
            >
              Save Company
            </Button>
          </form>
        </div>
      </Card>

      {/* Programmes, Offers, Rules, Coupons, Metrics, Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Layers className="size-4 text-brand-green" aria-hidden="true" />
            Add Programme
          </h2>
          <form
            action={(fd) => runAction("Programme", addProgrammeAction, fd)}
            className="mt-4 space-y-3 text-xs"
          >
            <select name="company_id" required className={selectClass}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input name="programme_name" required placeholder="Programme Name" className="h-9 text-xs" />
              <Input name="programme_slug" required placeholder="programme-slug" className="h-9 text-xs" />
              <select name="programme_type" className={selectClass}>
                <option value="2-Step">2-Step</option>
                <option value="1-Step">1-Step</option>
                <option value="Instant">Instant</option>
                <option value="Classic">Classic</option>
                <option value="ProTrack">ProTrack</option>
                <option value="FastTrack">FastTrack</option>
                <option value="Research Programme">Research Programme</option>
                <option value="Other">Other</option>
              </select>
              <Input name="payout_frequency" placeholder="Payout frequency" className="h-9 text-xs" />
              <Input name="profit_share_min" type="number" placeholder="Min split %" className="h-9 text-xs" />
              <Input name="profit_share_max" type="number" placeholder="Max split %" className="h-9 text-xs" />
            </div>
            <Input name="source_url" placeholder="Official source URL" className="h-9 text-xs" />
            <Button type="submit" size="sm" className="bg-brand-green text-white">
              Save Programme
            </Button>
          </form>
        </Card>

        <Card className="border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Add / Update Account Size & Fee
          </h2>
          <form
            action={(fd) => runAction("Account offer", upsertAccountOfferAction, fd)}
            className="mt-4 space-y-3 text-xs"
          >
            <select name="programme_id" required className={selectClass}>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.company_name} — {p.programme_name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input name="account_size" type="number" required placeholder="Account size (e.g. 100000)" className="h-9 text-xs" />
              <Input name="fee_amount" type="number" placeholder="Fee INR (blank = undisclosed)" className="h-9 text-xs" />
              <Input name="discounted_fee" type="number" placeholder="Discounted fee (optional)" className="h-9 text-xs" />
              <select name="fee_includes_gst" className={selectClass}>
                <option value="">GST undisclosed</option>
                <option value="true">Includes 18% GST</option>
                <option value="false">Excludes GST</option>
              </select>
            </div>
            <Input name="source_url" placeholder="Official pricing URL" className="h-9 text-xs" />
            <Button type="submit" size="sm" className="bg-brand-green text-white">
              Save Account Offer
            </Button>
          </form>
        </Card>

        <Card className="border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Edit Programme Rules
          </h2>
          <form
            action={(fd) => runAction("Programme rules", updateProgrammeRulesAction, fd)}
            className="mt-4 space-y-3 text-xs"
          >
            <select name="programme_id" required className={selectClass}>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.company_name} — {p.programme_name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input name="daily_drawdown_percent" type="number" step="0.1" placeholder="Daily DD %" className="h-9 text-xs" />
              <Input name="maximum_drawdown_percent" type="number" step="0.1" placeholder="Max DD %" className="h-9 text-xs" />
              <Input name="profit_target_percent" type="number" step="0.1" placeholder="Profit target %" className="h-9 text-xs" />
              <Input name="minimum_trading_days" type="number" placeholder="Min trading days" className="h-9 text-xs" />
              <Input name="drawdown_method" placeholder="Drawdown method (Static/Trailing)" className="h-9 text-xs" />
              <Input name="payout_cycle_days" type="number" placeholder="Payout cycle days" className="h-9 text-xs" />
              <select name="news_trading_allowed" className={selectClass}>
                <option value="">News trading: Not disclosed</option>
                <option value="true">News trading: Allowed</option>
                <option value="false">News trading: Not allowed</option>
              </select>
              <select name="overnight_trading_allowed" className={selectClass}>
                <option value="">Overnight: Not disclosed</option>
                <option value="true">Overnight: Allowed</option>
                <option value="false">Overnight: Not allowed</option>
              </select>
            </div>
            <Input name="refund_policy" placeholder="Refund policy" className="h-9 text-xs" />
            <Button type="submit" size="sm" className="bg-brand-green text-white">
              Save Rules
            </Button>
          </form>
        </Card>

        <Card className="border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Tag className="size-4 text-brand-green" aria-hidden="true" />
            Add / Update Coupon
          </h2>
          <form
            action={(fd) => runAction("Coupon", upsertCouponAction, fd)}
            className="mt-4 space-y-3 text-xs"
          >
            <select name="company_id" required className={selectClass}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input name="coupon_code" required placeholder="COUPON CODE" className="h-9 text-xs" />
              <select name="status" className={selectClass}>
                <option value="Unverified">Unverified</option>
                <option value="Active">Active</option>
                <option value="Expired">Expired</option>
                <option value="Disabled">Disabled</option>
              </select>
              <select name="discount_type" className={selectClass}>
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (INR)</option>
                <option value="other">Other</option>
              </select>
              <Input name="discount_value" type="number" placeholder="Discount value" className="h-9 text-xs" />
            </div>
            <Input name="expiry_date" type="date" className="h-9 text-xs" />
            <Input name="description" placeholder="Coupon description" className="h-9 text-xs" />
            <Input name="official_source_url" placeholder="Official source URL" className="h-9 text-xs" />
            <Button type="submit" size="sm" className="bg-brand-green text-white">
              Save Coupon
            </Button>
          </form>
        </Card>

        <Card className="border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Update Company Metric
          </h2>
          <form
            action={(fd) => runAction("Metric", upsertMetricAction, fd)}
            className="mt-4 space-y-3 text-xs"
          >
            <select name="company_id" required className={selectClass}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select name="metric_name" className={selectClass}>
                <option value="registered_users">Registered Users</option>
                <option value="active_traders">Active Traders</option>
                <option value="total_payouts">Total Payouts</option>
                <option value="total_payout_amount">Total Payout Amount</option>
                <option value="research_capital_allocated">Research Capital Allocated</option>
                <option value="other">Other</option>
              </select>
              <select name="attribution" className={selectClass}>
                <option value="Company reported">Company reported</option>
                <option value="Independently verified">Independently verified</option>
                <option value="Public record">Public record</option>
                <option value="User reported">User reported</option>
              </select>
              <Input name="metric_value" required placeholder="Value" className="h-9 text-xs" />
              <Input name="metric_unit" placeholder="Unit (e.g. INR, traders)" className="h-9 text-xs" />
            </div>
            <Input name="source_url" placeholder="Source URL" className="h-9 text-xs" />
            <Button type="submit" size="sm" className="bg-brand-green text-white">
              Save Metric
            </Button>
          </form>
        </Card>

        <Card className="border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Add Official Source URL
          </h2>
          <form
            action={(fd) => runAction("Source", addSourceAction, fd)}
            className="mt-4 space-y-3 text-xs"
          >
            <select name="company_id" required className={selectClass}>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select name="source_type" className={selectClass}>
              <option value="Official website">Official website</option>
              <option value="Official pricing page">Official pricing page</option>
              <option value="Official programme rules">Official programme rules</option>
              <option value="Official terms">Official terms</option>
              <option value="Official payout page">Official payout page</option>
              <option value="Government record">Government record</option>
              <option value="Other">Other</option>
            </select>
            <Input name="source_url" required placeholder="https://..." className="h-9 text-xs" />
            <Input name="source_title" placeholder="Source title" className="h-9 text-xs" />
            <Input name="content_summary" placeholder="Summary" className="h-9 text-xs" />
            <Button type="submit" size="sm" className="bg-brand-green text-white">
              Save Source
            </Button>
          </form>
        </Card>
      </div>

      {/* Data Import Logs & History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <History className="size-4 text-brand-green" aria-hidden="true" />
            Data Import History
          </h2>
          <div className="mt-4 space-y-2 text-xs">
            {importLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {log.import_name}
                  </div>
                  <div className="text-slate-500">
                    {log.companies_processed} firms · {log.programmes_processed} programmes ·{" "}
                    {log.offers_processed} offers · {log.coupons_processed} coupons
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className="text-[11px]">
                    {log.status}
                  </Badge>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {formatDateValue(log.started_at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Data History Audit
          </h2>
          <div className="mt-4 space-y-2 text-xs">
            {history.length === 0 ? (
              <p className="text-slate-500">No changes recorded yet.</p>
            ) : (
              history.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {h.entity_type} · {h.field_name}
                    </div>
                    <div className="text-slate-500">
                      {h.change_reason ?? "Updated"} by {h.changed_by ?? "system"}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {formatDateValue(h.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
