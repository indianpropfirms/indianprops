import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { getFirmProgrammesData } from "@/lib/propfirm-data";
import { getFirmChangeRequests } from "@/lib/propfirm-data";
import { programmeChangesAction } from "@/app/propfirm/management-actions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Layers, Edit3, Plus, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Trading Programmes | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export const instant = false;

type SearchParams = Promise<{ portal_status?: string; portal_message?: string }>;

const PROGRAMME_TYPES = [
  "1-Step",
  "2-Step",
  "3-Step",
  "Instant",
  "Classic",
  "FastTrack",
  "ProTrack",
  "Multiplier",
  "Research Programme",
  "Other",
];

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

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
        active
          ? "bg-emerald-50 text-emerald-800"
          : "bg-slate-100 text-slate-600"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function TypeBadge({ type }: { type: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-500">
      {type}
    </span>
  );
}

export default async function FirmProgrammesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const session = await requireFirmDashboardSession();
  const sp = await searchParams;
  const programmes = await getFirmProgrammesData(session.companyId);
  const pending = await getFirmChangeRequests(session.companyId);
  const pendingProgrammes = pending.filter(
    (r) => r.entity_type === "programme" && r.status === "Pending"
  );

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Trading Programmes
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Add, edit or remove your firm&apos;s trading programmes. Changes
              are reviewed by IndianProps before publishing.
            </p>
          </div>
          <Link
            href="/propfirm/pricing"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Clock className="size-3.5 mr-1" aria-hidden="true" />
            Manage pricing &amp; challenges
          </Link>
        </div>

        {(sp.portal_status || sp.portal_message) && (
          <FeedbackBanner
            status={sp.portal_status ?? "success"}
            message={sp.portal_message ?? ""}
          />
        )}

        <div className="space-y-6">
          {programmes.length === 0 ? (
            <Card>
              <div className="p-8 text-center">
                <Layers className="mx-auto size-12 text-slate-400" aria-hidden="true" />
                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                  No programmes yet
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add your first trading programme below.
                </p>
              </div>
            </Card>
          ) : (
            programmes.map((p) => (
              <Card key={p.id} className="border-slate-200 bg-white">
                <div className="p-4 border-b border-slate-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {p.programme_name}
                        </h3>
                        <StatusBadge active={p.active} />
                        <TypeBadge type={p.programme_type} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {p.programme_type} &middot;
                        {p.evaluation_type ?? "—"}
                      </p>
                      {p.description && (
                        <p className="mt-2 text-xs text-slate-600">
                          {p.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-end gap-2">
                      <Link
                        href={`/propfirm/programmes/${p.id}`}
                        className="text-xs font-medium text-brand-green hover:underline"
                      >
                        Edit <Edit3 className="size-3.5 ml-1" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div className="flex flex-col">
                      <span className="text-slate-500">Profit share</span>
                      <span className="font-medium text-slate-900">
                        {p.profit_share_min ?? "—"}% &ndash;
                        {p.profit_share_max ?? "—"}%
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-slate-500">Payout frequency</span>
                      <span className="font-medium text-slate-900">
                        {p.payout_frequency ?? "—"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <span className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500">
                      {p.phases.length} phase(s)
                    </span>
                    <span className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500">
                      {p.offers.length} account size(s)
                    </span>
                    <span className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500">
                      {p.rules ? "Rules set" : "No rules"}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <form action={programmeChangesAction}>
                    <input type="hidden" name="programme_id" value={p.id} />
                    <input type="hidden" name="delete" value="true" />
                    <Button
                      type="submit"
                      size="sm"
                      variant="outline"
                      className="h-8 px-2 text-xs text-red-600 hover:bg-red-50"
                    >
                      Remove programme
                    </Button>
                  </form>
                </div>
              </Card>
            ))
          )}

          <Card>
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Add new programme
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Each programme can have multiple account sizes, challenge
                phases and trading rules.
              </p>
            </div>
            <div className="p-6">
              <form action={programmeChangesAction} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-700">
                      Programme name
                    </label>
                    <Input
                      name="programme_name"
                      required
                      placeholder="e.g. 2-Step Challenge"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-700">
                      Programme type
                    </label>
                    <select
                      name="programme_type"
                      required
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                    >
                      {PROGRAMME_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-700">
                      Programme slug
                    </label>
                    <Input
                      name="programme_slug"
                      required
                      placeholder="e.g. 2-step-challenge"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                    <label className="text-xs font-medium text-slate-700">
                      Description
                    </label>
                    <textarea
                      name="description"
                      rows={2}
                      placeholder="Short description of this programme."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Evaluation type
                    </label>
                    <Input
                      name="evaluation_type"
                      placeholder="e.g. Evaluation"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Profit share min %
                    </label>
                    <Input
                      type="number"
                      name="profit_share_min"
                      min="0"
                      max="100"
                      step="0.1"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Profit share max %
                    </label>
                    <Input
                      type="number"
                      name="profit_share_max"
                      min="0"
                      max="100"
                      step="0.1"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Payout frequency
                    </label>
                    <Input
                      name="payout_frequency"
                      placeholder="e.g. Weekly"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Payout method
                    </label>
                    <Input
                      name="payout_method"
                      placeholder="e.g. Bank Transfer"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Refundable fee
                    </label>
                    <select
                      name="refundable_fee"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                    >
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                  <div className="space-y-2 lg:col-span-1">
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
                  <div className="space-y-2 lg:col-span-1">
                    <label className="text-xs font-medium text-slate-700">
                      Terms URL
                    </label>
                    <Input
                      name="source_url"
                      placeholder="https://example.com/terms"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                </div>
                <div className="pt-4">
                  <Button type="submit" className="h-11 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
                    <Plus className="size-4 mr-2" aria-hidden="true" />
                    Create programme
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>

        {pendingProgrammes.length > 0 && (
          <Card className="mt-6 border-slate-200 bg-white">
            <div className="p-4 border-b border-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Your pending programme submissions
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
                        Programme name
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Type
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Action
                      </th>
                      <th className="pb-3 px-4 text-xs font-medium text-slate-500">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingProgrammes.map((r) => {
                      const payload = r.payload as Record<string, unknown>;
                      const progName =
                        typeof payload.programme_name === "string"
                          ? payload.programme_name
                          : null;
                      const progType =
                        typeof payload.programme_type === "string"
                          ? payload.programme_type
                          : null;
                      return (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-medium text-slate-900 text-xs">
                            {progName ?? "—"}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-xs">
                            {progType ?? "—"}
                          </td>
                          <td className="py-3 px-4 text-slate-700 text-xs">
                            {r.action}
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
