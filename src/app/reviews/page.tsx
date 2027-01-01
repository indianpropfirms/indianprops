import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { getReviewsSession } from "@/lib/reviews-auth";
import { queryDb } from "@/lib/db";
import {
  getReviewsByUser,
  getRepliesByUser,
  getPayoutProofsByUser,
  getUserProfileById,
} from "@/lib/reviews-queries";
import { PayoutProofSubmission } from "@/components/reviews/payout-proof-submission";
import { MyReviewCard } from "@/components/reviews/my-review-card";
import { DisplayNameForm } from "@/components/reviews/display-name-form";
import { PayoutRequestResponse } from "@/components/reviews/payout-request-response";
import { ReviewSignInButton } from "@/components/reviews/sign-in-button";
import { Card } from "@/components/ui/card";
import { UserAvatar } from "@/components/reviews/user-avatar";

export const metadata: Metadata = {
  title: "Your Reviews | IndianProps",
  description: "Manage your submitted reviews and payout proof reports.",
};

export const instant = false;

export default async function ReviewsPage() {
  await connection();
  const session = await getReviewsSession();

  if (!session.authorized) {
    return (
      <div className="bg-slate-50 py-20 min-h-screen">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 text-center">
          <Card>
            <div className="p-8 text-center">
              <h2 className="text-xl font-semibold text-slate-900 mb-2">
                Sign in to access your reviews
              </h2>
              <p className="text-sm text-slate-600 mb-6">
                You need to sign in with your Google account to view and
                manage your reviews and payout proof reports.
              </p>
              <ReviewSignInButton />
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const [myReviews, myReplies, myPayoutProofs, firms, myProfile] =
    await Promise.all([
      getReviewsByUser(session.profileId),
      getRepliesByUser(session.profileId),
      getPayoutProofsByUser(session.profileId),
      queryDb<{ id: string; name: string }>(
        `select id, name from public.companies order by name asc`
      ),
      getUserProfileById(session.profileId),
    ]);

  const pendingRequests = myPayoutProofs.filter(
    (p) => p.status === "needs_more_information"
  ).length;

  return (
    <div className="bg-slate-50 py-8 sm:py-12 min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Your Reviews
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your submitted reviews, replies, and payout proof reports.
            </p>
          </div>
          {myProfile?.public_username ? (
            <Link
              href={`/trader/${myProfile.public_username}`}
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-brand-green hover:text-brand-green"
            >
              View public profile
            </Link>
          ) : null}
        </div>

        {pendingRequests > 0 ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {pendingRequests} payout proof report
            {pendingRequests > 1 ? "s" : ""} awaiting your response — see the
            Payout Proof Reports section below.
          </div>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* My Reviews */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900">
                  Your Reviews ({myReviews.length})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Edit or delete your reviews, or submit a new one from any
                  firm profile.
                </p>
              </div>
              <div className="p-0">
                {myReviews.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm text-slate-500">
                      You haven&apos;t submitted any reviews yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myReviews.map((review) => (
                      <MyReviewCard
                        key={review.id}
                        review={{ ...review, user: review.user ?? null }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* My Replies */}
            <Card>
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900">
                  Your Replies ({myReplies.length})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Replies you posted on other traders&apos; reviews.
                </p>
              </div>
              <div className="p-0">
                {myReplies.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm text-slate-500">
                      You haven&apos;t replied to any reviews yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myReplies.map((r) => (
                      <div key={r.id} className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/firms/${r.company_slug}`}
                            className="text-sm font-semibold text-slate-900 hover:text-brand-green"
                          >
                            {r.company_name}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {new Date(r.created_at).toLocaleDateString("en-IN")}
                          </p>
                        </div>
                        <p className="mt-1 rounded-lg bg-slate-50 p-2 text-[11px] italic text-slate-500">
                          On review ({r.review_rating}/5): {r.review_snippet}
                          {r.review_snippet.length >= 160 ? "…" : ""}
                        </p>
                        <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap">
                          {r.reply_text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* My Payout Proofs */}
          <div className="space-y-6">
            <Card>
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900">
                  Payout Proof Reports ({myPayoutProofs.length})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Track the status of your payout proof submissions.
                </p>
              </div>
              <div className="p-0">
                {myPayoutProofs.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm text-slate-500">
                      No payout proof reports submitted yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myPayoutProofs.map((p) => (
                      <div key={p.id} className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {p.company_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {p.programme_name ?? "Programme not specified"}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              p.status === "verified"
                                ? "bg-emerald-50 text-emerald-800"
                                : p.status === "rejected"
                                  ? "bg-rose-50 text-rose-800"
                                  : p.status === "needs_more_information"
                                    ? "bg-amber-50 text-amber-800"
                                    : "bg-slate-50 text-slate-800"
                            }`}
                          >
                            {p.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1 text-xs text-slate-600">
                          <div className="flex justify-between">
                            <span>Account Size:</span>
                            <span className="font-medium text-slate-900">
                              ₹{Number(p.account_size).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Payout Amount:</span>
                            <span className="font-medium text-slate-900">
                              ₹{Number(p.payout_amount).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Payout Date:</span>
                            <span>{p.payout_date}</span>
                          </div>
                          {p.processing_days !== null && (
                            <div className="flex justify-between">
                              <span>Processing Days:</span>
                              <span>{p.processing_days}</span>
                            </div>
                          )}
                          {p.notes && (
                            <div className="flex justify-between">
                              <span>Notes:</span>
                              <span className="truncate max-w-[200px]">{p.notes}</span>
                            </div>
                          )}
                          {p.review_reason && (
                            <p className="pt-1 text-[11px] text-slate-500">
                              Moderator note: {p.review_reason}
                            </p>
                          )}
                        </div>
                        {p.status === "needs_more_information" ? (
                          <PayoutRequestResponse
                            payoutId={p.id}
                            moderatorRequestNote={
                              p.moderator_request_note ?? p.review_reason ?? null
                            }
                          />
                        ) : null}
                        {p.trader_response_note &&
                        p.status === "needs_more_information" ? (
                          <p className="mt-2 text-[11px] text-slate-500">
                            Your response: {p.trader_response_note}
                          </p>
                        ) : null}
                        <p className="mt-2 text-[10px] text-slate-400">
                          Submitted: {p.submitted_at.slice(0, 10)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Profile card */}
            <Card>
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    initials={myProfile?.avatar_initials ?? "TR"}
                    size={36}
                  />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {myProfile?.display_name ?? "Trader"}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Member since{" "}
                      {(myProfile?.created_at ?? "").slice(0, 7)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <DisplayNameForm
                  currentName={myProfile?.display_name ?? ""}
                />
              </div>
            </Card>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="text-xs font-semibold text-slate-700 mb-4">
                How It Works
              </h3>
              <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
                <li>
                  Submit reviews for any prop firm listed on IndianProps.
                </li>
                <li>
                  Multiple reviews per firm are allowed.
                </li>
                <li>
                  Payout proof reports are reviewed by IndianProps before
                  public display.
                </li>
                <li>
                  Your email address is never shown publicly.
                </li>
              </ul>
            </div>

            <PayoutProofSubmission signedIn={true} companies={firms} />
          </div>
        </div>
      </div>
    </div>
  );
}
