"use client";

import * as React from "react";
import { useActionState } from "react";
import { submitReviewAction } from "@/app/reviews/actions";
import type { ReviewActionState } from "@/lib/review-action-types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star } from "lucide-react";

const initialState: ReviewActionState = { status: "idle", message: null };

const CATEGORIES = [
  { key: "challenge_experience", label: "Challenge Experience" },
  { key: "rules_transparency", label: "Rules Transparency" },
  { key: "customer_support", label: "Customer Support" },
  { key: "payout_experience", label: "Payout Experience" },
  { key: "trading_platform", label: "Trading Platform" },
];

const EXPERIENCE_QUESTIONS = [
  {
    key: "has_purchased_challenge",
    label: "Have you purchased a challenge?",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  {
    key: "has_passed_challenge",
    label: "Have you passed the challenge?",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "not_applicable", label: "Not applicable" },
    ],
  },
  {
    key: "has_received_payout",
    label: "Have you received a payout?",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "not_applicable", label: "Not applicable" },
    ],
  },
];

export function ReviewForm({
  companyId,
  existingRating,
  existingReview,
  existingCategories,
}: {
  companyId: string;
  existingRating?: number;
  existingReview?: string;
  existingCategories?: Record<string, number>;
}) {
  const [uploadNote, setUploadNote] = React.useState<string | null>(null);

  const [state, formAction, isPending] = useActionState(
    async (
      prev: ReviewActionState,
      formData: FormData
    ): Promise<ReviewActionState> => {
      const result = await submitReviewAction(prev, formData);
      const image = formData.get("review_image");
      if (
        result.status === "success" &&
        result.reviewId &&
        image instanceof File &&
        image.size > 0
      ) {
        if (image.size >= 500000) {
          setUploadNote("Image size must be less than 500 KB.");
        } else {
          const uploadData = new FormData();
          uploadData.set("review_id", result.reviewId);
          uploadData.set("file", image);
          try {
            const res = await fetch("/api/upload", {
              method: "POST",
              body: uploadData,
            });
            const data = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            setUploadNote(
              res.ok
                ? null
                : (data.error ?? "Image could not be uploaded.")
            );
          } catch {
            setUploadNote("Image could not be uploaded.");
          }
        }
      }
      return result;
    },
    initialState
  );

  const [rating, setRating] = React.useState(existingRating ?? 5);
  const [reviewText, setReviewText] = React.useState(existingReview ?? "");
  const [categoryRatings, setCategoryRatings] = React.useState<Record<string, number>>(
    existingCategories ?? {}
  );
  const [experienceAnswers, setExperienceAnswers] = React.useState<Record<string, string>>({});

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="company_id" value={companyId} />

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Overall Rating</label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => setRating(n)}
              className={`rounded p-1.5 transition-colors ${
                n <= rating ? "text-yellow-400 bg-yellow-50" : "text-slate-400 hover:text-yellow-400"
              }`}
            >
              <Star size={18} fill={n <= rating ? "#ca8a04" : "none"} stroke={n <= rating ? "none" : "currentColor"} strokeWidth={2} />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-slate-700">{rating} / 5</span>
        </div>
        <input type="hidden" name="overall_rating" value={rating} />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Your Review</label>
        <Textarea
          name="written_review"
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Share your experience with this prop firm..."
          rows={4}
          className="h-32"
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Category Ratings (Optional)</label>
        <div className="grid gap-2 sm:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const val = categoryRatings[cat.key] ?? 0;
            return (
              <div key={cat.key} className="space-y-1">
                <label className="text-xs font-medium text-slate-600">{cat.label}</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={`${cat.key}-${n}`}
                      onClick={() =>
                        setCategoryRatings((prev) => ({ ...prev, [cat.key]: n }))
                      }
                      className={`rounded p-1 transition-colors ${
                        n <= val ? "text-brand-green bg-brand-green/10" : "text-slate-400 hover:text-brand-green"
                      }`}
                    >
                      <Star size={14} fill={n <= val ? "#15803d" : "none"} stroke={n <= val ? "none" : "currentColor"} strokeWidth={2} />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Your Experience</label>
        {EXPERIENCE_QUESTIONS.map((q) => {
          const val = experienceAnswers[q.key] ?? "";
          return (
            <div key={q.key} className="space-y-1">
              <label className="text-xs font-medium text-slate-600">{q.label}</label>
              <div className="flex gap-2">
                {q.options.map((opt) => (
                  <label key={opt.value} className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="radio"
                      name={q.key}
                      value={opt.value}
                      checked={val === opt.value}
                      onChange={(e) =>
                        setExperienceAnswers((prev) => ({
                          ...prev,
                          [q.key]: e.target.value,
                        }))
                      }
                      className="rounded text-brand-green focus:ring-brand-green"
                    />
                    <span className="text-xs text-slate-700">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">
          Add an Image (Optional, &lt; 500 KB, JPG / PNG / WebP)
        </label>
        <input
          type="file"
          name="review_image"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const selected = e.target.files?.[0] ?? null;
            if (selected && selected.size >= 500000) {
              setUploadNote("Image size must be less than 500 KB.");
              e.target.value = "";
            } else {
              setUploadNote(null);
            }
          }}
          className="w-full text-xs text-slate-600 file:mr-2 file:rounded-md file:border file:border-slate-200 file:bg-white file:px-2 file:py-1 file:text-xs"
        />
      </div>

      {uploadNote && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-900">
          {uploadNote}
        </div>
      )}

      {state.status === "error" && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-900">
          {state.message}
        </div>
      )}

      <Button
        type="submit"
        disabled={isPending}
        className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
      >
        {isPending ? "Submitting…" : "Submit Review"}
      </Button>
    </form>
  );
}
