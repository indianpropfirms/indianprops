"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "./user-avatar";
import { RatingStars } from "./rating-stars";
import { ThumbsUp, MoreHorizontal } from "lucide-react";
import {
  voteHelpfulAction,
  type ReviewActionState,
  initialReviewState,
} from "@/app/reviews/actions";

const CATEGORY_LABELS: Record<string, string> = {
  challenge_experience: "Challenge Experience",
  rules_transparency: "Rules Transparency",
  customer_support: "Customer Support",
  payout_experience: "Payout Experience",
  trading_platform: "Trading Platform",
};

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

type CategoryRating = {
  category: string;
  rating: number;
};

type ReviewCardData = {
  id: string;
  user_id: string;
  overall_rating: number;
  written_review: string;
  status: string;
  created_at: string;
  updated_at: string;
  helpful_count?: number;
  user_has_voted_helpful?: boolean;
  user?: {
    id: string;
    display_name: string;
    avatar_initials: string;
  } | null;
  category_ratings?: CategoryRating[];
  has_purchased_challenge?: string | null;
  has_passed_challenge?: string | null;
  has_received_payout?: string | null;
  reply_type?: string;
};

type ReviewCardProps = {
  review: ReviewCardData;
  userId: string | null;
  isOwner?: boolean;
  onEdit?: (review: ReviewCardData) => void;
  onDelete?: (reviewId: string) => void;
};

export function ReviewCard({
  review,
  userId,
  isOwner = false,
  onEdit,
  onDelete,
}: ReviewCardProps) {
  const [userHasVoted, setUserHasVoted] = React.useState(
    review.user_has_voted_helpful ?? false
  );
  const [helpfulCount, setHelpfulCount] = React.useState(
    review.helpful_count ?? 0
  );

  const handleVote = async () => {
    if (!userId) return;
    const fd = new FormData();
    fd.set("review_id", review.id);
    fd.set("user_id", userId);
    fd.set("action", userHasVoted ? "unvote" : "vote");
    const result: ReviewActionState = await voteHelpfulAction(
      { ...initialReviewState },
      fd
    );
    if (result.status === "success") {
      setUserHasVoted(!userHasVoted);
      setHelpfulCount(userHasVoted ? helpfulCount - 1 : helpfulCount + 1);
    }
  };

  return (
    <Card className="border-slate-200 bg-white">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <UserAvatar initials={review.user?.avatar_initials ?? "TR"} size={28} />
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2">
              <h4 className="text-sm font-semibold text-slate-900 truncate">
                {review.user?.display_name ?? "Trader"}
              </h4>
            </div>
            <p className="text-[11px] text-slate-500">
              {new Date(review.created_at).toLocaleDateString("en-IN")}
            </p>
          </div>
          {isOwner && onEdit && onDelete ? (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={() => onEdit(review)}
              >
                <MoreHorizontal size={14} />
              </Button>
            </div>
          ) : null}
        </div>

        <div className="mt-2 mb-3 flex items-center gap-2">
          <RatingStars rating={review.overall_rating} size={14} />
          <span className="text-xs text-slate-500">{review.overall_rating} / 5</span>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed mb-3">
          {review.written_review}
        </p>

        {review.category_ratings && review.category_ratings.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {review.category_ratings.map((cat: CategoryRating) => (
              <span
                key={cat.category}
                className="inline-flex items-center rounded-full border border-slate-200 px-2 py-0.5 text-[10px] text-slate-600"
              >
                {CATEGORY_LABELS[cat.category] ?? cat.category}: {cat.rating}
              </span>
            ))}
          </div>
        ) : null}

        {(review.has_purchased_challenge || review.has_passed_challenge || review.has_received_payout) ? (
          <div className="mb-3 space-y-1 text-xs text-slate-600">
            {review.has_purchased_challenge && (
              <div className="flex items-center gap-1">
                <span className="font-medium">{EXPERIENCE_LABELS.has_purchased_challenge}:</span>
                <span>{EXPERIENCE_VALUE_LABELS.has_purchased_challenge[review.has_purchased_challenge ?? "no"]}</span>
              </div>
            )}
            {review.has_passed_challenge && (
              <div className="flex items-center gap-1">
                <span className="font-medium">{EXPERIENCE_LABELS.has_passed_challenge}:</span>
                <span>{EXPERIENCE_VALUE_LABELS.has_passed_challenge[review.has_passed_challenge ?? "no"]}</span>
              </div>
            )}
            {review.has_received_payout && (
              <div className="flex items-center gap-1">
                <span className="font-medium">{EXPERIENCE_LABELS.has_received_payout}:</span>
                <span>{EXPERIENCE_VALUE_LABELS.has_received_payout[review.has_received_payout ?? "no"]}</span>
              </div>
            )}
          </div>
        ) : null}

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleVote}
              disabled={!userId}
              className={`rounded-lg px-2 py-1 text-xs transition-colors ${
                userHasVoted
                  ? "text-brand-green bg-brand-green/5"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ThumbsUp size={14} />
              <span>{helpfulCount}</span>
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
