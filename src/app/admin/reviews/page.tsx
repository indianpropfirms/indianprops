import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getAdminReviews,
  getContentReports,
  getModerationAuditLogs,
} from "@/lib/reviews-queries";
import {
  hideReplyAction,
  hideReviewAction,
  resolveContentReportAction,
  restoreReviewAction,
} from "@/app/reviews/actions";

export const metadata: Metadata = {
  title: "Review Moderation | IndianProps",
};

export const instant = false;

const REVIEW_STATUSES = ["active", "hidden_by_admin", "reported", "all"];
const REPORT_STATUSES = ["pending", "reviewed", "dismissed", "all"];

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; reportStatus?: string }>;
}) {
  await connection();
  const session = await getAdminSession();
  if (!session.authorized) return null;

  const sp = await searchParams;
  const reviewStatus = REVIEW_STATUSES.includes(sp.status ?? "")
    ? (sp.status as string)
    : "active";
  const reportStatus = REPORT_STATUSES.includes(sp.reportStatus ?? "")
    ? (sp.reportStatus as string)
    : "pending";

  const [reviews, reports, auditLogs] = await Promise.all([
    getAdminReviews(reviewStatus),
    getContentReports(reportStatus === "all" ? undefined : reportStatus),
    getModerationAuditLogs(50),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reviews &amp; Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review community reports, moderate content with recorded reasons, and
          inspect the moderation history.
        </p>
      </div>

      {/* Content Reports */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Content Reports ({reports.length})
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {REPORT_STATUSES.map((s) => (
              <Link
                key={s}
                href={`/admin/reviews?reportStatus=${s}&status=${reviewStatus}`}
                className={`rounded-full px-3 py-1 font-medium ${
                  reportStatus === s
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">No reports in this view.</p>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => {
              const report = r as Record<string, string | null>;
              return (
                <div
                  key={report.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 capitalize">
                      {report.reason}
                    </span>
                    <span className="text-slate-500">by {report.reporter_name ?? "Trader"}</span>
                    {report.company_name ? (
                      <span className="text-slate-500">· {report.company_name}</span>
                    ) : null}
                    <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-slate-600">
                      {report.status}
                    </span>
                  </div>
                  {report.details ? (
                    <p className="text-slate-700">{report.details}</p>
                  ) : null}
                  {report.review_text ? (
                    <p className="rounded-lg bg-white p-2 text-slate-800">
                      Review: {report.review_text}
                    </p>
                  ) : null}
                  {report.reply_text ? (
                    <p className="rounded-lg bg-white p-2 text-slate-800">
                      Reply: {report.reply_text}
                    </p>
                  ) : null}
                  {report.status === "pending" ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {report.review_id ? (
                        <form action={hideReviewAction} className="flex flex-wrap gap-2">
                          <input type="hidden" name="review_id" value={report.review_id} />
                          <input
                            name="review_reason"
                            required
                            placeholder="Reason for hiding review"
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 w-56"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white"
                          >
                            Hide Review
                          </button>
                        </form>
                      ) : null}
                      {report.reply_id ? (
                        <form action={hideReplyAction} className="flex flex-wrap gap-2">
                          <input type="hidden" name="reply_id" value={report.reply_id} />
                          <input
                            name="review_reason"
                            required
                            placeholder="Reason for hiding reply"
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 w-56"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white"
                          >
                            Hide Reply
                          </button>
                        </form>
                      ) : null}
                      <form action={resolveContentReportAction} className="flex gap-2">
                        <input type="hidden" name="report_id" value={report.id ?? ""} />
                        <input
                          name="review_reason"
                          required
                          placeholder="Reason for dismissing"
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 w-48"
                        />
                        <button
                          type="submit"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-800"
                        >
                          Dismiss
                        </button>
                      </form>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Reviews */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Reviews ({reviews.length})
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {REVIEW_STATUSES.map((s) => (
              <Link
                key={s}
                href={`/admin/reviews?status=${s}&reportStatus=${reportStatus}`}
                className={`rounded-full px-3 py-1 font-medium ${
                  reviewStatus === s
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews in this view.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/firms/${review.company_slug}`}
                    className="font-semibold text-slate-900 hover:text-brand-green"
                  >
                    {review.company_name}
                  </Link>
                  <span className="text-slate-500">by {review.display_name}</span>
                  <span className="font-medium text-amber-700">
                    {review.overall_rating} / 5
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
                    {review.status}
                  </span>
                  <span className="ml-auto text-slate-400">
                    {review.created_at.slice(0, 10)} · {review.report_count} report(s)
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {review.written_review}
                </p>
                <div className="pt-1">
                  {review.status === "active" ? (
                    <form action={hideReviewAction} className="flex flex-wrap gap-2">
                      <input type="hidden" name="review_id" value={review.id} />
                      <input
                        name="review_reason"
                        required
                        placeholder="Reason for hiding this review"
                        className="rounded-lg border border-slate-200 px-2 py-1 w-64"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white"
                      >
                        Hide Review
                      </button>
                    </form>
                  ) : (
                    <form action={restoreReviewAction} className="flex flex-wrap gap-2">
                      <input type="hidden" name="review_id" value={review.id} />
                      <input
                        name="review_reason"
                        required
                        placeholder="Reason for restoring this review"
                        className="rounded-lg border border-slate-200 px-2 py-1 w-64"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-brand-green px-3 py-1 font-semibold text-white"
                      >
                        Restore Review
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Audit Log */}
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
