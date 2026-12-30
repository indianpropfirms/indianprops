import type { Metadata } from "next";
import { connection } from "next/server";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { getFirmMetricsData } from "@/lib/propfirm-data";
import { getFirmChangeRequests } from "@/lib/propfirm-data";
import { metricChangesAction } from "@/app/propfirm/management-actions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BarChart3 } from "lucide-react";
import { STATISTIC_METRICS } from "@/lib/portal-validation";

export const metadata: Metadata = {
  title: "Business Statistics | IndianProps Firm Portal",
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

export default async function FirmStatisticsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const session = await requireFirmDashboardSession();
  const sp = await searchParams;
  const metrics = await getFirmMetricsData(session.companyId);
  const pending = await getFirmChangeRequests(session.companyId);
  const pendingMetrics = pending.filter(
    (r) => r.entity_type === "company_metric" && r.status === "Pending"
  );

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Business Statistics
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Submit or update your firm&apos;s reported statistics. All
              submissions are labelled Firm-reported until independently
              verified.
            </p>
          </div>
        </div>

        {(sp.portal_status || sp.portal_message) && (
          <FeedbackBanner
            status={sp.portal_status ?? "success"}
            message={sp.portal_message ?? ""}
          />
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="size-5 text-brand-green" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              Submit a statistic
            </h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Select a metric, enter the value and unit. Leave unit blank if
            not applicable.
          </p>
          <form action={metricChangesAction} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Statistic
                </label>
                <select
                  name="metric_name"
                  required
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                >
                  <option value="">Select a statistic</option>
                  {STATISTIC_METRICS.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">
                  Value
                </label>
                <Input
                  name="metric_value"
                  required
                  placeholder="Enter value"
                  className="h-9 bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Unit
                </label>
                <Input
                  name="metric_unit"
                  placeholder="e.g. traders, INR, %"
                  className="h-9 bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Source URL
                </label>
                <Input
                  name="source_url"
                  placeholder="https://example.com/stats"
                  className="h-9 bg-white text-xs"
                />
              </div>
            </div>
            <Button type="submit" className="h-10 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
              Submit statistic
            </Button>
          </form>
        </div>

        <Card>
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Your submitted statistics
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              All statistics below are Firm-reported until independently
              verified by IndianProps.
            </p>
          </div>
          <div className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Statistic
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Value
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Unit
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Attribution
                    </th>
                    <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                      Last updated
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-4 text-center text-xs text-slate-500"
                      >
                        No statistics submitted yet.
                      </td>
                    </tr>
                  ) : (
                    metrics.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {m.metric_name
                            .replace(/_/g, " ")
                            .replace(/\b\w/g, (c) => c.toUpperCase())}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {m.metric_value}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {m.metric_unit ?? "—"}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              m.attribution === "Firm-reported"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {m.attribution}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-xs">
                          {m.last_verified_at ?? "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {pendingMetrics.length > 0 && (
          <Card className="mt-6 border-slate-200 bg-white">
            <div className="p-4 border-b border-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Your pending statistic submissions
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
                        Statistic
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Value
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingMetrics.map((r) => {
                      const payload = r.payload as Record<string, unknown>;
                      return (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-medium text-slate-900 text-xs">
                            {typeof payload.metric_name === "string"
                              ? payload.metric_name
                              : "—"}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-xs">
                            {typeof payload.metric_value === "string"
                              ? payload.metric_value
                              : "—"}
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

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-xs font-semibold text-slate-700 mb-2">
            How statistics are used
          </h3>
          <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
            <li>
              Statistics you submit are labelled <b>Firm-reported</b> on your
              public profile until IndianProps independently verifies them.
            </li>
            <li>
              Each submission creates a change request with the previous and
              new value for review.
            </li>
            <li>
              Only approved statistics become visible on your public firm
              profile.
            </li>
            <li>
              Do not submit fabricated numbers &mdash; all figures must come
              from your own records.
            </li>
          </ul>
        </div>
      </div>
    </PortalShell>
  );
}
