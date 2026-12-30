import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/reviews/user-avatar";
import { RatingStars } from "@/components/reviews/rating-stars";
import { getUserProfileByDisplayName } from "@/lib/reviews-queries";
import { getReviewsByUser, getPayoutProofsByUser } from "@/lib/reviews-queries";

export async function generateMetadata({
  params,
}: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `${username} — Trader Profile | IndianProps`,
    description: `View reviews and payout reports by ${username} on IndianProps.`,
  };
}

async function getTraderSession(): Promise<{
  authorized: true;
  user: { id: string; email: string; name?: string | null };
} | {
  authorized: false;
  user: null;
}> {
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!backendUrl || !publishableKey) {
    return { authorized: false, user: null };
  }
  try {
    const cookieStore = await cookies();
    const auth = createServerAuth({
      baseUrl: `${backendUrl}/auth`,
      publishableKey,
      cookies: cookieStore,
    });
    const { data } = await auth.getUser();
    const user = data?.user;
    if (!user) {
      return { authorized: false, user: null };
    }
    return {
      authorized: true,
      user: {
        id: user.id,
        email: user.email ?? "",
        name: user.name,
      },
    };
  } catch {
    return { authorized: false, user: null };
  }
}

async function TraderProfileContent({
  params,
}: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const session = await getTraderSession();

  const profile = await getUserProfileByDisplayName(username);
  if (!profile) {
    notFound();
  }

  const [myReviews, myPayoutProofs] = await Promise.all([
    getReviewsByUser(profile.id),
    getPayoutProofsByUser(profile.id),
  ]);

  return (
    <div className="bg-slate-50 py-8 sm:py-12 min-h-screen">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 mb-8">
          <div className="flex items-start gap-4">
            <UserAvatar
              initials={profile.avatar_initials}
              size={48}
            />
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {profile.display_name}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Member since{" "}
                <time dateTime={profile.created_at}>
                  {new Date(profile.created_at).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "long",
                  })}
                </time>
              </p>
            </div>
            <div className="flex items-end gap-2">
              <Badge
                variant="outline"
                className="border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
              >
                Trader
              </Badge>
            </div>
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
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                      {review.user?.avatar_initials ?? profile.avatar_initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        {review.user?.display_name ?? profile.display_name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(review.created_at).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <RatingStars rating={review.overall_rating} size={14} />
                    <span className="text-xs text-slate-500">
                      {review.overall_rating} / 5
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed mb-2">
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

        {/* Payout Proofs */}
        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-6">
            Payout Proof Reports ({myPayoutProofs.length})
          </h2>
          {myPayoutProofs.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-slate-500">
                No payout proof reports submitted yet.
              </p>
            </Card>
          ) : (
            <div className="divide-y divide-slate-100">
              {myPayoutProofs.map((p) => (
                <div key={p.id} className="p-4 border-b border-slate-50 last:border-b-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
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
                    {p.processing_days && (
                      <div className="flex justify-between">
                        <span>Processing Days:</span>
                        <span>{p.processing_days}</span>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-[10px] text-slate-400">
                    Submitted:{new Date(p.submitted_at).toLocaleDateString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Sign in to edit */}
        {!session.authorized && (
          <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600 mb-4">
              Sign in to edit your reviews and payout reports.
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.href = `/login?redirect=/trader/${username}`;
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              Sign in with Google
            </button>
          </div>
        )}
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
