"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, Pencil, Trash2 } from "lucide-react";
import { UserAvatar } from "@/components/reviews/user-avatar";
import { RatingStars } from "@/components/reviews/rating-stars";
import {
  deleteReviewAction,
  editReviewAction,
} from "@/app/reviews/actions";
import {
  type ReviewActionState,
  initialReviewState,
} from "@/lib/review-action-types";

const CATEGORIES = [
  { key: "challenge_experience", label: "Challenge Experience" },
  { key: "rules_transparency", label: "Rules Transparency" },
  { key: "customer_support", label: "Customer Support" },
  { key: "payout_experience", label: "Payout Experience" },
  { key: "trading_platform", label: "Trading Platform" },
];

const EXPERIENCE_LABELS: Record<string, string> = {
  has_purchased_challenge: "Purchased Challenge",
  has_passed_challenge: "Passed Challenge",
  has_received_payout: "Received Payout",
};

const EXPERIENCE_VALUE_LABELS: Record<string, Record<string, string>> = {
  has_purchased_challenge: { yes: "Yes", no: "No" },
  has_passed_challenge: { yes: "Yes", no: "No", not_applicable: "N/A" },
  has_received_payout: { yes: "Yes", no: "No", not_applicable: "N/A" },
};

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.label])
);

type MyReviewCardData = {
  id: string;
  overall_rating: number;
  written_review: string;
  has_purchased_challenge?: string | null;
  has_passed_challenge?: string | null;
  has_received_payout?: string | null;
  created_at: string;
  updated_at: string;
  helpful_count?: number;
  company_name?: string;
  company_slug?: string;
  category_ratings?: { category: string; rating: number }[];
  images?: { id: string }[];
  user?: { display_name: string; avatar_initials: string } | null;
};

export function MyReviewCard({ review }: { review: MyReviewCardData }) {
  const [editing, setEditing] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [gone, setGone] = React.useState(false);
  const [savedNote, setSavedNote] = React.useState<string | null>(null);

  const [editState, editAction, editPending] = useActionState(
    async (prev: ReviewActionState, formData: FormData) => {
      const result = await editReviewAction(prev, formData);
      if (result.status === "success") {
        setEditing(false);
        setSavedNote("Review updated.");
      }
      return result;
    },
    initialReviewState
  );

  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: ReviewActionState, formData: FormData) => {
      const result = await deleteReviewAction(prev, formData);
      if (result.status === "success") setGone(true);
      return result;
    },
    initialReviewState
  );

  const [rating, setRating] = React.useState(review.overall_rating);
  const [reviewText, setReviewText] = React.useState(review.written_review);
  const initialCats = React.useMemo(() => {
    const m: Record<string, number> = {};
    review.category_ratings?.forEach((c) => {
      m[c.category] = c.rating;
    });
    return m;
  }, [review.category_ratings]);
  const [categoryRatings, setCategoryRatings] =
    React.useState<Record<string, number>>(initialCats);

  if (gone) {
    return (
      <div className="p-6 text-center text-sm text-slate-500">
        Review deleted.
      </div>
    );
  }

  return (
    <Card className="border-slate-200 bg-white">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <UserAvatar
            initials={review.user?.avatar_initials ?? "TR"}
            size={28}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link
                  href={`/firms/${review.company_slug}`}
                  className="text-sm font-semibold text-slate-900 hover:text-brand-green"
                >
                  {review.company_name}
                </Link>
                <p className="text-[11px] text-slate-500">
                  {new Date(review.created_at).toLocaleDateString("en-IN")}
                  {review.updated_at.slice(0, 10) !==
                  review.created_at.slice(0, 10)
                    ? " · edited"
                    : ""}
                </p>
              </div>
              {!editing && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(true);
                      setSavedNote(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-50"
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>

        {confirmDelete ? (
          <form
            action={deleteAction}
            className="mt-3 rounded-lg border border-rose-100 bg-rose-50 p-3"
          >
            <input type="hidden" name="review_id" value={review.id} />
            <p className="text-xs text-rose-900 mb-2">
              Delete this review? This cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={deletePending}
                className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {deletePending ? "Deleting…" : "Yes, Delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {editing ? (
          <form action={editAction} className="mt-3 space-y-4">
            <input type="hidden" name="review_id" value={review.id} />
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-700">
                Overall Rating
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setRating(n)}
                    className={`rounded p-1.5 transition-colors ${
                      n <= rating
                        ? "text-yellow-400 bg-yellow-50"
                        : "text-slate-400 hover:text-yellow-400"
                    }`}
                  >
                    <Star
                      size={18}
                      fill={n <= rating ? "#ca8a04" : "none"}
                      stroke={n <= rating ? "none" : "currentColor"}
                      strokeWidth={2}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm font-medium text-slate-700">
                  {rating} / 5
                </span>
              </div>
              <input type="hidden" name="overall_rating" value={rating} />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-700">
                Your Review
              </label>
              <textarea
                name="written_review"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={4}
                required
                minLength={10}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-600">
                Category Ratings (Optional)
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {CATEGORIES.map((cat) => {
                  const val = categoryRatings[cat.key] ?? 0;
                  return (
                    <div key={cat.key} className="space-y-1">
                      <label className="text-[11px] font-medium text-slate-600">
                        {cat.label}
                      </label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            type="button"
                            key={`${cat.key}-${n}`}
                            onClick={() =>
                              setCategoryRatings((prev) => ({
                                ...prev,
                                [cat.key]: n,
                              }))
                            }
                            className={`rounded p-1 transition-colors ${
                              n <= val
                                ? "text-brand-green bg-brand-green/10"
                                : "text-slate-400 hover:text-brand-green"
                            }`}
                          >
                            <Star
                              size={14}
                              fill={n <= val ? "#15803d" : "none"}
                              stroke={n <= val ? "none" : "currentColor"}
                              strokeWidth={2}
                            />
                          </button>
                        ))}
                      </div>
                      {val > 0 ? (
                        <input
                          type="hidden"
                          name={`cat_${cat.key}`}
                          value={val}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            {editState.status === "error" ? (
              <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                {editState.message}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={editPending}
                className="bg-brand-green text-xs font-semibold text-white hover:bg-[#166534]"
              >
                {editPending ? "Saving…" : "Save Changes"}
              </Button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="mt-2 mb-3 flex items-center gap-2">
              <RatingStars rating={review.overall_rating} size={14} />
              <span className="text-xs text-slate-500">
                {review.overall_rating} / 5
              </span>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed mb-3 whitespace-pre-wrap">
              {review.written_review}
            </p>

            {review.images && review.images.length > 0 ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {review.images.map((image) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={image.id}
                    src={`/api/evidence/${image.id}`}
                    alt="Image attached to review"
                    className="h-24 w-24 rounded-lg border border-slate-200 object-cover bg-slate-100"
                  />
                ))}
              </div>
            ) : null}

            {review.category_ratings && review.category_ratings.length > 0 ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {review.category_ratings.map((cat) => (
                  <span
                    key={cat.category}
                    className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] text-slate-600"
                  >
                    {CATEGORY_LABELS[cat.category] ?? cat.category}: {cat.rating}
                  </span>
                ))}
              </div>
            ) : null}

            {(review.has_purchased_challenge ||
              review.has_passed_challenge ||
              review.has_received_payout) ? (
              <div className="mb-1 space-y-1 text-xs text-slate-600">
                {(
                  [
                    "has_purchased_challenge",
                    "has_passed_challenge",
                    "has_received_payout",
                  ] as const
                ).map((key) =>
                  review[key] ? (
                    <div key={key} className="flex items-center gap-1">
                      <span className="font-medium">
                        {EXPERIENCE_LABELS[key]}:
                      </span>
                      <span>
                        {EXPERIENCE_VALUE_LABELS[key][
                          review[key] ?? "no"
                        ] ?? "—"}
                      </span>
                    </div>
                  ) : null
                )}
              </div>
            ) : null}

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                {review.helpful_count ?? 0} found this helpful
              </span>
            </div>
          </>
        )}

        {savedNote ? (
          <p className="mt-2 text-xs text-brand-green">{savedNote}</p>
        ) : null}
        {deleteState.status === "error" ? (
          <p className="mt-2 text-xs text-rose-700">{deleteState.message}</p>
        ) : null}
      </div>
    </Card>
  );
}
