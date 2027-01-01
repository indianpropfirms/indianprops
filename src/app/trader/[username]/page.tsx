import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/reviews/user-avatar";
import { RatingStars } from "@/components/reviews/rating-stars";
import {
  getPublicPayoutProofsByUser,
  getReviewsByUser,
  getUserProfileByUsername,
} from "@/lib/reviews-queries";

export async function generateMetadata({
  params,
}: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `${username} — Trader Profile | IndianProps`,
    description: `View reviews and approved payout reports by ${username} on IndianProps.`,
  };
}

async function TraderProfileContent({
  params,
}: { params: Promise<{ username: string }> }) {
  await connection();
  const { username } = await params;

  const profile = await getUserProfileByUsername(username);
  if (!profile) {
    notFound();
  }

  const [myReviews, approvedPayouts] = await Promise.all([
    getReviewsByUser(profile.id),
    getPublicPayoutProofsByUser(profile.id),
  ]);

  return (
    <div className="bg-slate-50 py-8 sm:py-12 min-h-screen">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/firms"
          className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900 mb-5"
        >
          ← Explore Trading Firms
        </Link>

        {/* Header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 mb-8">
          <div className="flex items-start gap-4">
            <UserAvatar initials={profile.avatar_initials} size={48} />
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {profile.display_name}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Member since {profile.created_at.slice(0, 7)}
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
            >
              Trader
            </Badge>
          </div>
        </div>

        {/* Reviews */}
        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">
            Reviews ({myReviews.length})
          </h2>
          {myReviews.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-slate-500">
                No reviews submitted yet.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {myReviews.map((review) => (
                <Card key={review.id} className="p-4">
                  <div className="flex items-start gap-3 mb-2">
                    <UserAvatar initials={profile.avatar_initials} size={32} />
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/firms/${review.company_slug}`}
                        className="text-sm font-semibold text-slate-900 hover:text-brand-green"
                      >
                        {review.company_name}
                      </Link>
                      <p className="text-[11px] text-slate-500">
                        {review.created_at.slice(0, 10)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <RatingStars rating={review.overall_rating} size={14} />
                    <span className="text-xs text-slate-500">
                      {review.overall_rating} / 5
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed mb-2 whitespace-pre-wrap">
                    {review.written_review}
                  </p>
                  {review.category_ratings &&
                    review.category_ratings.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2">
                        {review.category_ratings.map((cat) => (
                          <span
                            key={cat.category}
                            className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] text-slate-600"
                          >
                            {cat.category.replace(/_/g, " ")}: {cat.rating}
                          </span>
                        ))}
                      </div>
                    )}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                    <span className="text-xs text-slate-500">
                      {review.helpful_count ?? 0} helpful
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Approved Payout Reports */}
        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">
            Approved Payout Reports ({approvedPayouts.length})
          </h2>
          {approvedPayouts.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-slate-500">
                No approved payout reports published yet.
              </p>
            </Card>
          ) : (
            <div className="divide-y divide-slate-100">
              {approvedPayouts.map((p) => (
                <div key={p.id} className="p-4 border-b border-slate-50 last:border-b-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm font-medium text-slate-900">
                      {p.company_name}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                        User Submitted
                      </span>
                      {p.has_screenshot ? (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          Screenshot Submitted
                        </span>
                      ) : null}
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                        Admin Verified
                      </span>
                    </div>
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function TraderProfilePage({
  params,
}: { params: Promise<{ username: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="bg-slate-50 py-14 text-center text-sm text-slate-500">
          Loading trader profile...
        </div>
      }
    >
      <TraderProfileContent params={params} />
    </Suspense>
  );
}
