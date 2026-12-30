import type { Metadata } from "next";
import { connection } from "next/server";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { queryDb } from "@/lib/db";
import { getFirmChangeRequests } from "@/lib/propfirm-data";
import { formatINR } from "@/lib/portal-validation";
import { FileCheck2, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { payoutReportAction } from "@/app/propfirm/management-actions";

export const metadata: Metadata = {
  title: "Payout Reports | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export const instant = false;

type SearchParams = Promise<{ portal_status?: string; portal_message?: string }>;

function FeedbackBanner({ status, message }: { status: string; message: string }) {
  const isError = status === "error";
  return (
    <div
      className={`rounded-lg border p-3 text-xs ${
        isError
          ? "border-red-100 bg-red-50 text-red-900"
          : "border-emerald-100 bg-emerald-50 text-emerald-900"
      }`}
    >
      {message}
    </div>
  );
}

export default async function FirmPayoutsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const session = await requireFirmDashboardSession();
  const sp = await searchParams;
  const payouts = await queryDb<{
    id: string;
    trader_display_name: string;
    account_size: string | number;
    programme_label: string | null;
    payout_amount: string | number;
    payout_date: string;
    processing_days: number | null;
    payment_method: string | null;
    status: string;
    reference_id: string | null;
    notes: string | null;
    public_approval: string;
    created_at: string;
  }>(
    `select id, trader_display_name, account_size::text, programme_label,
            payout_amount::text, payout_date::text, processing_days,
            payment_method, status, reference_id, notes, public_approval,
            created_at::text
     from public.firm_payout_reports
     where company_id = $1
     order by payout_date desc, created_at desc
     limit 200`,
    [session.companyId]
  );
  const pending = await getFirmChangeRequests(session.companyId);
  const pendingPayouts = pending.filter(
    (r) => r.entity_type === "payout_report" && r.status === "Pending"
  );

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Payout Reports
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Submit individual payout records. Trader names are anonymised on
              public reports by default. New submissions are reviewed by
              IndianProps.
            </p>
          </div>
        </div>

        {(sp.portal_status || sp.portal_message) && (
          <FeedbackBanner
            status={sp.portal_status ?? "success"}
            message={sp.portal_message ?? ""}
          />
        )}

        <Card>
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center gap-2 mb-3">
              <FileCheck2 className="size-5 text-brand-green" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Submit a payout record
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Enter payout details. The trader&apos;s display name can be
              initials or an anonymised label for public reports.
            </p>
            <form action={payoutReportAction} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Trader display name
                  </label>
                  <Input
                    name="trader_display_name"
                    required
                    placeholder="e.g. S. Trader"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-700">
                    Account size (INR)
                  </label>
                  <Input
                    type="number"
                    name="account_size"
                    step="0.01"
                    required
                    placeholder="₹50,00,000"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Programme
                  </label>
                  <Input
                    name="programme_label"
                    required
                    placeholder="e.g. 2-Step"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Payout amount (INR)
                  </label>
                  <Input
                    type="number"
                    name="payout_amount"
                    step="0.01"
                    required
                    placeholder="₹1,00,000"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Payout date
                  </label>
                  <Input
                    type="date"
                    name="payout_date"
                    required
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Processing days
                  </label>
                  <Input
                    type="number"
                    name="processing_days"
                    min="0"
                    max="3650"
                    placeholder="Days"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Payment method
                  </label>
                  <select
                    name="payment_method"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    <option value="">Select</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI">UPI</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Status
                  </label>
                  <select
                    name="status"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    <option value="Processed">Processed</option>
                    <option value="Pending">Pending</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Reference ID
                  </label>
                  <Input
                    name="reference_id"
                    placeholder="Optional reference"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Notes
                  </label>
                  <Input
                    name="notes"
                    placeholder="Optional notes"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Public approval
                  </label>
                  <select
                    name="public_approval"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    <option value="Not requested">Not requested</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-xs font-medium text-slate-700">
                    Consent confirmed
                  </label>
                  <select
                    name="consent_confirmed"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Supporting evidence uploads are private and stored securely.
                Contact IndianProps to attach evidence to a submitted payout.
              </p>
              <Button type="submit" className="h-10 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
                Submit payout record
              </Button>
            </form>
          </div>
        </Card>

        <Card>
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Search className="size-4 text-slate-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Your payout records
              </h2>
            </div>
          </div>
          <div className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Trader
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Account size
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
                  {payouts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-4 text-center text-xs text-slate-500"
                      >
                        No payout records yet.
                      </td>
                    </tr>
                  ) : (
                    payouts.map((p) => (
                      <tr key={p.id}>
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {pendingPayouts.length > 0 && (
          <Card className="mt-6 border-slate-200 bg-white">
            <div className="p-4 border-b border-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Your pending payout submissions
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                These payout reports await IndianProps review before any public
                display.
              </p>
            </div>
            <div className="p-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Trader
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Payout amount
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingPayouts.map((r) => {
                      const payload = r.payload as Record<string, unknown>;
                      return (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-medium text-slate-900 text-xs">
                            {typeof payload.trader_display_name === "string"
                              ? payload.trader_display_name
                              : "—"}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-xs">
                            {formatINR(
                              typeof payload.payout_amount === "string"
                                ? Number(payload.payout_amount)
                                : (payload.payout_amount as number | null)
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-xs">
                            {new Date(r.created_at).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        )}
      </div>
    </PortalShell>
  );
}
