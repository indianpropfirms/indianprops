import type { Metadata } from "next";
import { connection } from "next/server";
import { queryDb } from "@/lib/db";
import { ReviewForm } from "@/components/reviews/review-form";
import { Card } from "@/components/ui/card";
import { Link } from "@/components/ui/link";

export const metadata: Metadata = {
  title: "Firm Profile | Prop Firm Portal",
};

export const instant = false;

export default async function FirmProfilePage({
  params,
}: { params: { firmId: string } }) {
  await connection();

  const firmId = params.firmId;

  const firm = await queryDb<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    website_url: string | null;
    logo_url: string | null;
    created_at: string;
  }>(
    `select id, name, slug, description, website_url, logo_url, created_at from prop_firms where id = $1`,
    [firmId]
  );

  if (!firm[0]) {
    return <div>Firm not found</div>;
  }

  const reviews = await queryDb<{
    id: string;
    user_name: string;
    rating: number;
    review_text: string;
    created_at: string;
  }>(
    `select id, user_name, rating, review_text, created_at from reviews where firm_id = $1 order by created_at desc`,
    [firmId]
  );

  return (
    <div className="bg-slate-50 py-8 min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link href="/" className="text-sm text-brand-green hover:underline">
            ← Back to all firms
          </Link>
          <div className="flex items-start gap-4 mt-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[24px] font-bold text-slate-600">
              {firm[0].name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                {firm[0].name}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {firm[0].description || "No description available."}
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-8">
          <Link href={`/propfirm/${firmId}`} className="px-4 py-2 rounded-md text-sm font-medium bg-brand-green text-white">
            Overview
          </Link>
          <Link href={`/propfirm/${firmId}/reviews`} className="px-4 py-2 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100">
            Reviews
          </Link>
        </div>

        <section className="mt-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Customer Reviews ({reviews.length})
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Share your experience with this prop firm.
              </p>
            </div>
          </div>

          <Card>
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                Write a Review
              </h2>
            </div>
            <div className="p-6">
              <ReviewForm firmId={firmId} onSubmitSuccess={() => {}} />
            </div>
          </Card>

          {reviews.length === 0 ? (
            <Card className="mt-8 p-8 text-center">
              <p className="text-sm text-slate-500">
                No reviews yet. Be the first to share your experience.
              </p>
            </Card>
          ) : (
            <div className="mt-8 space-y-4">
              {reviews.map((review) => (
                <Card key={review.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-600">
                      {review.user_name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        {review.user_name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span key={star} className={`text-[10px] ${star <= review.rating ? "text-yellow-400" : "text-slate-300"}`}>
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {review.review_text}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}