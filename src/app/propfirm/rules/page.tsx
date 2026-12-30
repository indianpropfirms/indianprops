import type { Metadata } from "next";
import { connection } from "next/server";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { getFirmProgrammesData } from "@/lib/propfirm-data";
import { getFirmChangeRequests } from "@/lib/propfirm-data";
import { rulesChangesAction } from "@/app/propfirm/management-actions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SlidersHorizontal } from "lucide-react";

export const metadata: Metadata = {
  title: "Trading Rules | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export const instant = false;

type SearchParams = Promise<{ portal_status?: string; portal_message?: string }>;

const BOOLEAN_FIELDS = [
  "news_trading_allowed",
  "overnight_trading_allowed",
  "weekend_trading_allowed",
  "algo_trading_allowed",
  "copy_trading_allowed",
  "ea_trading_allowed",
  "hedging_allowed",
  "stop_loss_required",
] as const;

const BOOLEAN_LABELS: Record<string, string> = {
  news_trading_allowed: "News trading allowed",
  overnight_trading_allowed: "Overnight holding allowed",
  weekend_trading_allowed: "Weekend holding allowed",
  algo_trading_allowed: "Algorithmic trading allowed",
  copy_trading_allowed: "Copy trading allowed",
  ea_trading_allowed: "EA/bot trading allowed",
  hedging_allowed: "Hedging allowed",
  stop_loss_required: "Stop loss required",
};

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

export default async function FirmRulesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const session = await requireFirmDashboardSession();
  const sp = await searchParams;
  const programmes = await getFirmProgrammesData(session.companyId);
  const pending = await getFirmChangeRequests(session.companyId);
  const pendingRules = pending.filter(
    (r) => r.entity_type === "programme_rules" && r.status === "Pending"
  );

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Trading Rules
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage drawdown, profit targets, trading day requirements and
              policy rules for each programme.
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
              <SlidersHorizontal className="mx-auto size-12 text-slate-400" aria-hidden="true" />
              <h3 className="mt-4 text-sm font-semibold text-slate-900">
                No programmes available
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Create a trading programme first to add trading rules.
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
                      {p.programme_type} &middot;
                      {p.rules ? "Rules configured" : "No rules set yet"}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <form action={rulesChangesAction}>
                  <input
                    type="hidden"
                    name="programme_id"
                    value={p.id}
                  />
                  {p.rules && (
                    <input type="hidden" name="rules_id" value={p.rules.id} />
                  )}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Daily drawdown %
                      </label>
                      <Input
                        type="number"
                        name="daily_drawdown_percent"
                        step="0.01"
                        defaultValue={String(p.rules?.daily_drawdown_percent ?? "")}
                        placeholder="e.g. 5"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Maximum drawdown %
                      </label>
                      <Input
                        type="number"
                        name="maximum_drawdown_percent"
                        step="0.01"
                        defaultValue={String(p.rules?.maximum_drawdown_percent ?? "")}
                        placeholder="e.g. 10"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Drawdown type
                      </label>
                      <select
                        name="drawdown_method"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                      >
                        <option value="">Select</option>
                        <option value="Static">Static</option>
                        <option value="Trailing">Trailing</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Profit target %
                      </label>
                      <Input
                        type="number"
                        name="profit_target_percent"
                        step="0.01"
                        defaultValue={String(p.rules?.profit_target_percent ?? "")}
                        placeholder="e.g. 8"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Min trading days
                      </label>
                      <Input
                        type="number"
                        name="minimum_trading_days"
                        defaultValue={String(p.rules?.minimum_trading_days ?? "")}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Max trading days
                      </label>
                      <Input
                        type="number"
                        name="maximum_trading_days"
                        defaultValue={String(p.rules?.maximum_trading_days ?? "")}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Max open positions
                      </label>
                      <Input
                        type="number"
                        name="maximum_open_positions"
                        defaultValue={String(p.rules?.maximum_open_positions ?? "")}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Payout cycle days
                      </label>
                      <Input
                        type="number"
                        name="payout_cycle_days"
                        defaultValue={String(p.rules?.payout_cycle_days ?? "")}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Payout processing days
                      </label>
                      <Input
                        type="number"
                        name="payout_processing_days"
                        defaultValue={String(p.rules?.payout_processing_days ?? "")}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Minimum payout (INR)
                      </label>
                      <Input
                        type="number"
                        name="minimum_payout"
                        step="0.01"
                        defaultValue={String(p.rules?.minimum_payout ?? "")}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Payout currency
                      </label>
                      <Input
                        name="payout_currency"
                        defaultValue={p.rules?.payout_currency ?? "INR"}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">
                        Profit split
                      </label>
                      <Input
                        name="profit_split"
                        defaultValue={p.rules?.profit_split ?? ""}
                        placeholder="e.g. 80/20"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                      <label className="text-xs font-medium text-slate-700">
                        Refund policy
                      </label>
                      <textarea
                        name="refund_policy"
                        rows={2}
                        defaultValue={p.rules?.refund_policy ?? ""}
                        placeholder="Refund terms and conditions."
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                      <label className="text-xs font-medium text-slate-700">
                        Additional rules
                      </label>
                      <textarea
                        name="additional_rules"
                        rows={2}
                        defaultValue={p.rules?.additional_rules ?? ""}
                        placeholder="Any other restrictions or notes."
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                      <label className="text-xs font-medium text-slate-700">
                        Source URL
                      </label>
                      <Input
                        name="source_url"
                        defaultValue={p.rules?.source_url ?? ""}
                        placeholder="https://example.com/rules"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <h4 className="text-xs font-semibold text-slate-700 mb-2">
                      Policy rules
                    </h4>
                    <div className="grid gap-2 sm:grid-cols-4">
                      {BOOLEAN_FIELDS.map((field) => (
                        <label key={field} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            name={field}
                            defaultChecked={
                              p.rules?.[field as keyof typeof p.rules] === true
                            }
                            className="rounded border-slate-300 text-brand-green focus:ring-brand-green"
                          />
                          <span className="text-xs text-slate-700">
                            {BOOLEAN_LABELS[field]}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <Button type="submit" className="h-10 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
                      Submit trading rules
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          ))
        )}

        {pendingRules.length > 0 && (
          <Card className="mt-6 border-slate-200 bg-white">
            <div className="p-4 border-b border-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Your pending rules submissions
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
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingRules.map((r) => {
                      const payload = r.payload as Record<string, unknown>;
                      const prog = programmes.find(
                        (p) => p.id === payload.programme_id
                      );
                      return (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-medium text-slate-900 text-xs">
                            {prog?.programme_name ?? "—"}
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
