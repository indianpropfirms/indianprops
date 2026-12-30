import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { getUserProfileByGoogleSub } from "@/lib/reviews-queries";
import { getReviewsByUser, getPayoutProofsByUser } from "@/lib/reviews-queries";
import { ReviewCard } from "@/components/reviews/review-card";
import { Card } from "@/components/ui/card";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Your Reviews | IndianProps",
  description: "Manage your submitted reviews and payout proof reports.",
};

export const instant = false;

async function getReviewsSession(): Promise<{
  authorized: true;
  user: { id: string; email: string; name?: string | null };
} | {
  authorized: false;
  reason: "unauthenticated" | "not_configured";
  user: null;
}> {
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!backendUrl || !publishableKey) {
    return { authorized: false, reason: "not_configured", user: null };
  }

  const cookieStore = await cookies();
  const auth = createServerAuth({
    baseUrl: `${backendUrl}/auth`,
    publishableKey,
    cookies: cookieStore,
  });

  const { data } = await auth.getUser();
  const user = data?.user;
  if (!user) {
    return { authorized: false, reason: "unauthenticated", user: null };
  }

  return {
    authorized: true,
    user: {
      id: user.id,
      email: user.email ?? "",
      name: user.name,
    },
  };
}

export default async function ReviewsPage() {
  // Force dynamic rendering so auth is checked per-request
  await cookies();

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
              <Link
                href="/"
                className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534] rounded-lg px-4 py-3 text-center"
              >
                Continue with Google
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const profile = await getUserProfileByGoogleSub(session.user.id);
  if (!profile) {
    redirect("/");
  }

  const [myReviews, myPayoutProofs] = await Promise.all([
    getReviewsByUser(profile.id),
    getPayoutProofsByUser(profile.id),
  ]);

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
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* My Reviews */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900">
                  Your Reviews ({myReviews.length})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  You can edit or delete your own reviews at any time.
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
                      <ReviewCard
                        key={review.id}
                        review={review}
                        userId={profile.id}
                        isOwner={true}
                      />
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
                          {p.processing_days && (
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
                        </div>
                        <p className="mt-2 text-[10px] text-slate-400">
                          Submitted:{new Date(p.submitted_at).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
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
          </div>
        </div>
      </div>
    </div>
  );
}
