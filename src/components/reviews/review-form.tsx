"use client";

import * as React from "react";
import { useActionState } from "react";
import { submitReviewAction } from "@/app/propfirm/review-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Star } from "lucide-react";

const initialReviewState = { status: "idle", message: null as string | null };

export function ReviewForm({
  firmId,
  onSubmitSuccess,
}: {
  firmId: string;
  onSubmitSuccess?: () => void;
}) {
  const [state, formAction, isPending] = useActionState(
    async (_prev: typeof initialReviewState, formData: FormData) => {
      return submitReviewAction(formData);
    },
    initialReviewState
  );

  const [rating, setRating] = React.useState(5);
  const [reviewText, setReviewText] = React.useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("firm_id", firmId);
    formData.append("rating", String(rating));
    formData.append("review_text", reviewText);
    await formAction(formData);
    if (state.status === "success") {
      onSubmitSuccess?.();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Overall Rating</label>
        <div className="flex items-center gap-1">
          {[5, 4, 3, 2, 1].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className={`rounded p-1.5 transition-colors ${
                star <= rating ? "text-yellow-400 bg-yellow-50" : "text-slate-400 hover:text-yellow-400"
              }`}
            >
              <Star size={18} fill={star <= rating ? "#ca8a04" : "none"} stroke={star <= rating ? "none" : "currentColor"} strokeWidth={2} />
            </button>
          ))}
          <span className="text-sm font-medium text-slate-700">{rating} / 5</span>
        </div>
        <input type="hidden" name="rating" value={rating} />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Your Review</label>
        <Textarea
          name="review_text"
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Share your experience with this prop firm..."
          rows={4}
          required
          className="h-32"
        />
      </div>

      {state.status === "error" && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-900">
          {state.message}
        </div>
      )}

      <button type="submit" disabled={isPending} className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
        {isPending ? "Submitting…" : "Submit Review"}
      </button>
    </form>
  );
}