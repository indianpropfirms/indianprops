import type { Metadata } from "next";
import { connection } from "next/server";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { getFirmProgrammesData } from "@/lib/propfirm-data";
import { getFirmChangeRequests } from "@/lib/propfirm-data";
import { offerChangesAction } from "@/app/propfirm/management-actions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, ReceiptText } from "lucide-react";
import { formatINR } from "@/lib/portal-validation";

export const metadata: Metadata = {
  title: "Pricing & Challenges | IndianProps Firm Portal",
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

export default async function FirmPricingPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const session = await requireFirmDashboardSession();
  const sp = await searchParams;
  const programmes = await getFirmProgrammesData(session.companyId);
  const pending = await getFirmChangeRequests(session.companyId);
  const pendingOffers = pending.filter(
    (r) => r.entity_type === "account_offer" && r.status === "Pending"
  );

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Pricing &amp; Challenges
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage account sizes and challenge fees for each programme. All
              amounts are in INR. New submissions are reviewed by IndianProps
              before appearing on your public profile.
            </p>
          </div>
        </div>

        {(sp.portal_status || sp.portal_message) && (
          <FeedbackBanner
            status={sp.portal_status ?? "success"}
            message={sp.portal_message ?? ""}
          />
        )}

        {programmes.length === 0 ? (
          <Card>
            <div className="p-8 text-center">
              <ReceiptText className="mx-auto size-12 text-slate-400" aria-hidden="true" />
              <h3 className="mt-4 text-sm font-semibold text-slate-900">
                No programmes available
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Create a trading programme first to add pricing.
              </p>
            </div>
          </Card>
        ) : (
          programmes.map((p) => (
            <Card key={p.id} className="border-slate-200 bg-white">
              <div className="p-4 border-b border-slate-50">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {p.programme_name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {p.programme_type} &middot; {p.offers.length} account size(s)
                    </p>
                  </div>
                  <a
                    href={`/propfirm/programmes/${p.id}`}
                    className="text-xs font-medium text-brand-green hover:underline"
                  >
                    Manage programme
                  </a>
                </div>
              </div>
              <div className="p-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="pb-3 text-xs font-medium text-slate-500">
                          Account size
                        </th>
                        <th className="pb-3 text-xs font-medium text-slate-500">
                          Fee (INR)
                        </th>
                        <th className="pb-3 text-xs font-medium text-slate-500">
                          Discounted fee (INR)
                        </th>
                        <th className="pb-3 text-xs font-medium text-slate-500">
                          GST included
                        </th>
                        <th className="pb-3 text-xs font-medium text-slate-500">
                          Status
                        </th>
                        <th className="pb-3 text-right text-xs font-medium text-slate-500">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {p.offers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-4 text-center text-xs text-slate-500"
                          >
                            No account sizes added yet.
                          </td>
                        </tr>
                      ) : (
                        p.offers.map((o) => (
                          <tr key={o.id}>
                            <td className="py-3 font-medium text-slate-900">
                              {formatINR(o.account_size)}
                            </td>
                            <td className="py-3 text-slate-700">
                              {formatINR(o.fee_amount ?? null)}
                            </td>
                            <td className="py-3 text-slate-700">
                              {formatINR(o.discounted_fee ?? null)}
                            </td>
                            <td className="py-3 text-slate-700">
                              {o.fee_includes_gst === true ? "Yes" : "No"}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  o.active
                                    ? "bg-emerald-50 text-emerald-800"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {o.active ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <form action={offerChangesAction}>
                                <input type="hidden" name="offer_id" value={o.id} />
                                <input type="hidden" name="programme_id" value={p.id} />
                                <input type="hidden" name="delete" value="true" />
                                <Button
                                  type="submit"
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2 text-xs text-red-600 hover:bg-red-50"
                                >
                                  Remove
                                </Button>
                              </form>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <form action={offerChangesAction} className="mt-6 space-y-3">
                  <input
                    type="hidden"
                    name="programme_id"
                    value={p.id}
                  />
                  <div className="grid gap-3 sm:grid-cols-5">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Account size
                      </label>
                      <Input
                        type="number"
                        name="account_size"
                        placeholder="500000"
                        required
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Fee (INR)
                      </label>
                      <Input
                        type="number"
                        name="fee_amount"
                        step="0.01"
                        placeholder="₹ fee"
                        required
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Discounted fee
                      </label>
                      <Input
                        type="number"
                        name="discounted_fee"
                        step="0.01"
                        placeholder="₹ discounted"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        GST included
                      </label>
                      <select
                        name="fee_includes_gst"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                      >
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Active
                      </label>
                      <select
                        name="active"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                      >
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                  </div>
                  <Button type="submit" className="h-9 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
                    <Plus className="size-4 mr-2" aria-hidden="true" />
                    Add account size
                  </Button>
                </form>
              </div>
            </Card>
          ))
        )}

        {pendingOffers.length > 0 && (
          <Card className="mt-6 border-slate-200 bg-white">
            <div className="p-4 border-b border-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Your pending pricing submissions
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                These changes await IndianProps approval before going public.
              </p>
            </div>
            <div className="p-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Programme
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Account size
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Fee (INR)
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingOffers.map((r) => {
                      const payload = r.payload as Record<string, unknown>;
                      const prog = programmes.find(
                        (p) => p.id === payload.programme_id
                      );
                      const acctSize =
                        typeof payload.account_size === "string"
                          ? Number(payload.account_size)
                          : (payload.account_size as number | null);
                      const feeAmt =
                        typeof payload.fee_amount === "string"
                          ? Number(payload.fee_amount)
                          : (payload.fee_amount as number | null);
                      return (
                        <tr key={r.id}>
                          <td className="py-3 px-4 text-slate-700 text-xs">
                            {prog?.programme_name ?? "—"}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 text-xs">
                            {formatINR(acctSize)}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-xs">
                            {formatINR(feeAmt)}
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
