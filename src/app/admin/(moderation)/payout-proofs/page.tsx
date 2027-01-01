import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminPayoutProofs,
  getEvidenceForPayoutReport,
  getModerationAuditLogs,
} from "@/lib/reviews-queries";
import {
  approvePayoutProofAction,
  rejectPayoutProofAction,
  requestMoreInfoPayoutProofAction,
} from "@/app/reviews/actions";

export const metadata: Metadata = {
  title: "Payout Proof Moderation | IndianProps",
};

export const instant = false;

const STATUSES = [
  "pending_review",
  "verified",
  "rejected",
  "needs_more_information",
  "all",
];

export default async function AdminPayoutProofsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await connection();
  const session = await getAdminSession();
  if (!session.authorized) return null;

  const sp = await searchParams;
  const status = STATUSES.includes(sp.status ?? "")
    ? (sp.status as string)
    : "pending_review";

  const [proofs, auditLogs] = await Promise.all([
    getAdminPayoutProofs(status),
    getModerationAuditLogs(50),
  ]);

  const evidenceByReport = await Promise.all(
    proofs.map(async (p) => ({
      payoutId: p.id,
      evidence: await getEvidenceForPayoutReport(p.id),
    }))
  );
  const evidenceMap = new Map(evidenceByReport.map((e) => [e.payoutId, e.evidence]));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Payout Proofs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review trader-submitted payout reports and private evidence before any
          public approval. Personal and payment details stay hidden from public pages.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Submissions ({proofs.length})
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {STATUSES.map((s) => (
              <Link
                key={s}
                href={`/admin/payout-proofs?status=${s}`}
                className={`rounded-full px-3 py-1 font-medium ${
                  status === s
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {s.replace(/_/g, " ")}
              </Link>
            ))}
          </div>
        </div>

        {proofs.length === 0 ? (
          <p className="text-sm text-slate-500">No submissions in this view.</p>
        ) : (
          <div className="space-y-4">
            {proofs.map((p) => {
              const evidence = evidenceMap.get(p.id) ?? [];
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {p.company_name}
                    </span>
                    <span className="text-slate-600">· {p.display_name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                      {p.status.replace(/_/g, " ")}
                    </span>
                    <span className="text-slate-400">
                      Submitted {p.submitted_at.slice(0, 10)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div>
                      <span className="text-slate-500">Account Size</span>
                      <p className="font-semibold text-slate-900">
                        ₹{p.account_size.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Payout</span>
                      <p className="font-semibold text-slate-900">
                        ₹{p.payout_amount.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Payout Date</span>
                      <p className="font-medium text-slate-900">{p.payout_date}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Processing Days</span>
                      <p className="font-medium text-slate-900">
                        {p.processing_days ?? "—"}
                      </p>
                    </div>
                  </div>

                  {p.notes ? (
                    <p className="rounded-lg bg-slate-50 p-2 text-slate-700">
                      Trader note: {p.notes}
                    </p>
                  ) : null}
                  {p.moderator_request_note ? (
                    <p className="text-slate-500">
                      Request sent to trader: {p.moderator_request_note}
                    </p>
                  ) : null}
                  {p.trader_response_note ? (
                    <p className="rounded-lg bg-emerald-50 p-2 text-emerald-900">
                      Trader response: {p.trader_response_note}
                      {p.trader_responded_at
                        ? ` (${p.trader_responded_at.slice(0, 16).replace("T", " ")})`
                        : ""}
                    </p>
                  ) : null}
                  {p.review_reason && !p.moderator_request_note ? (
                    <p className="text-slate-500">
                      Previous decision note: {p.review_reason}
                    </p>
                  ) : null}

                  {evidence.length > 0 ? (
                    <div>
                      <p className="font-semibold text-slate-700 mb-2">
                        Private Evidence ({evidence.length})
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {evidence.map((e) => (
                          <div key={e.id} className="text-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/api/evidence/${e.id}`}
                              alt="Submitted payout evidence"
                              className="h-32 w-32 rounded-lg border border-slate-200 object-cover bg-slate-100"
                            />
                            <p className="mt-1 text-[10px] text-slate-500">
                              {Math.round(e.size_bytes / 1024)} KB
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-500">No screenshot attached.</p>
                  )}

                  <div className="flex flex-wrap items-start gap-2 pt-2 border-t border-slate-100">
                    {[
                      {
                        action: approvePayoutProofAction,
                        label: "Approve & Verify",
                        className: "bg-brand-green text-white",
                      },
                      {
                        action: requestMoreInfoPayoutProofAction,
                        label: "Needs More Information",
                        className: "bg-amber-600 text-white",
                      },
                      {
                        action: rejectPayoutProofAction,
                        label: "Reject",
                        className: "bg-rose-700 text-white",
                      },
                    ].map(({ action, label, className }) => (
                      <form
                        key={label}
                        action={action}
                        className="flex flex-wrap gap-2"
                      >
                        <input type="hidden" name="payout_id" value={p.id} />
                        <input
                          name="review_reason"
                          required
                          placeholder="Decision reason"
                          className="rounded-lg border border-slate-200 px-2 py-1 w-48"
                        />
                        <button
                          type="submit"
                          className={`rounded-lg px-3 py-1 font-semibold ${className}`}
                        >
                          {label}
                        </button>
                      </form>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Moderation History
        </h2>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-slate-500">No moderation actions recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Action</th>
                  <th className="px-3 py-2 font-semibold">Entity</th>
                  <th className="px-3 py-2 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2 text-slate-500">
                      {log.created_at.slice(0, 16).replace("T", " ")}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900">
                      {log.action.replace(/_/g, " ")}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {log.entity_type} {log.entity_id?.slice(0, 8)}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{log.reason ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
