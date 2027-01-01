"use client";

import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "./user-avatar";
import { RatingStars } from "./rating-stars";
import { ThumbsUp, Reply, ShieldCheck, Flag } from "lucide-react";
import {
  voteHelpfulAction,
  submitReplyAction,
  deleteReplyAction,
  reportContentAction,
} from "@/app/reviews/actions";
import {
  type ReviewActionState,
  initialReviewState,
} from "@/lib/review-action-types";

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

export type ReviewReplyData = {
  id: string;
  review_id: string;
  user_id: string | null;
  firm_user_id: string | null;
  reply_type: string;
  reply_text: string;
  status: string;
  created_at: string;
  updated_at: string;
  user?: {
    display_name: string;
    avatar_initials: string;
    public_username?: string | null;
  } | null;
  firm_name?: string | null;
};

export type ReviewCardData = {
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
    display_name: string;
    avatar_initials: string;
    public_username?: string | null;
  } | null;
  category_ratings?: CategoryRating[];
  images?: { id: string }[];
  has_purchased_challenge?: string | null;
  has_passed_challenge?: string | null;
  has_received_payout?: string | null;
  replies?: ReviewReplyData[];
  company_name?: string;
  company_slug?: string;
};

type ReviewCardProps = {
  review: ReviewCardData;
  userId: string | null;
  firmUserId: string | null;
};

export function ReviewCard({
  review,
  userId,
  firmUserId,
}: ReviewCardProps) {
  const [userHasVoted, setUserHasVoted] = React.useState(
    review.user_has_voted_helpful ?? false
  );
  const [helpfulCount, setHelpfulCount] = React.useState(
    review.helpful_count ?? 0
  );
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [replyText, setReplyText] = React.useState("");
  const [firmReplyText, setFirmReplyText] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [showReport, setShowReport] = React.useState(false);
  const [reportReason, setReportReason] = React.useState("spam");
  const [reportDetails, setReportDetails] = React.useState("");
  const [reportStatus, setReportStatus] = React.useState<string | null>(null);

  const replies = (review.replies ?? []).filter(
    (r) => r.status === "active"
  );
  const traderNameSlug = review.user?.public_username ?? "trader";

  const handleVote = async () => {
    if (!userId) return;
    setActionError(null);
    const fd = new FormData();
    fd.set("review_id", review.id);
    fd.set("action", userHasVoted ? "unvote" : "vote");
    const result: ReviewActionState = await voteHelpfulAction(
      { ...initialReviewState },
      fd
    );
    if (result.status === "success") {
      setUserHasVoted(!userHasVoted);
      setHelpfulCount(userHasVoted ? helpfulCount - 1 : helpfulCount + 1);
    } else {
      setActionError(result.message);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, replyType: "trader_reply" | "official_firm_response") => {
    e.preventDefault();
    const text = replyType === "trader_reply" ? replyText : firmReplyText;
    if (!text.trim()) return;
    setSubmitting(true);
    setActionError(null);
    const fd = new FormData();
    fd.set("review_id", review.id);
    fd.set("reply_type", replyType);
    fd.set("reply_text", text.trim());
    const result: ReviewActionState = await submitReplyAction(
      { ...initialReviewState },
      fd
    );
    if (result.status === "success") {
      if (replyType === "trader_reply") setReplyText("");
      else setFirmReplyText("");
    } else {
      setActionError(result.message);
    }
    setSubmitting(false);
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!confirm("Delete this reply?")) return;
    setActionError(null);
    const fd = new FormData();
    fd.set("reply_id", replyId);
    const result: ReviewActionState = await deleteReplyAction(
      { ...initialReviewState },
      fd
    );
    if (result.status !== "success") setActionError(result.message);
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData();
    fd.set("review_id", review.id);
    fd.set("reason", reportReason);
    fd.set("details", reportDetails.trim());
    const result: ReviewActionState = await reportContentAction(
      { ...initialReviewState },
      fd
    );
    setReportStatus(
      result.status === "success" ? "Report submitted." : result.message
    );
    if (result.status === "success") {
      setShowReport(false);
      setReportDetails("");
    }
    setSubmitting(false);
  };

  return (
    <Card className="border-slate-200 bg-white">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <UserAvatar initials={review.user?.avatar_initials ?? "TR"} size={28} />
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2">
              <h4 className="text-sm font-semibold text-slate-900 truncate">
                <Link
                  href={`/trader/${traderNameSlug}`}
                  className="text-slate-900 hover:text-brand-green"
                >
                  {review.user?.display_name ?? "Trader"}
                </Link>
              </h4>
            </div>
            <p className="text-[11px] text-slate-500">
              {new Date(review.created_at).toLocaleDateString("en-IN")}
            </p>
          </div>
        </div>

        <div className="mt-2 mb-3 flex items-center gap-2">
          <RatingStars rating={review.overall_rating} size={14} />
          <span className="text-xs text-slate-500">{review.overall_rating} / 5</span>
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
              title={userId ? "Mark as helpful" : "Sign in to vote"}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors ${
                userHasVoted
                  ? "text-brand-green bg-brand-green/5"
                  : "text-slate-600 hover:bg-slate-50"
              } disabled:opacity-50`}
            >
              <ThumbsUp size={14} />
              <span>{helpfulCount}</span>
            </button>
            {userId ? (
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-50"
              >
                <Flag size={13} />
                Report
              </button>
            ) : null}
          </div>
          {!userId && !firmUserId ? (
            <Link href="/reviews" className="text-[11px] text-brand-green hover:underline">
              Sign in to reply
            </Link>
          ) : null}
        </div>

        {actionError ? (
          <p className="mt-2 text-xs text-rose-700">{actionError}</p>
        ) : null}
        {reportStatus ? (
          <p className="mt-2 text-xs text-brand-green">{reportStatus}</p>
        ) : null}

        {showReport && userId ? (
          <form onSubmit={handleReport} className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-800">Report this review</p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="spam">Spam</option>
              <option value="offensive">Offensive content</option>
              <option value="fake">Misleading or fake</option>
              <option value="other">Other</option>
            </select>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              rows={2}
              placeholder="Optional details for our moderators"
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Submit Report
              </button>
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {/* Replies Section (one level only: Review -> Replies) */}
        {replies.length > 0 && (
          <div className="mt-4 border-t border-slate-50 pt-4">
            <div className="mb-3 flex items-center gap-2">
              <Reply size={14} className="text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">
                Replies ({replies.length})
              </span>
            </div>
            {replies.map((reply: ReviewReplyData) => {
              const canDelete =
                (reply.user_id !== null && reply.user_id === userId) ||
                (reply.firm_user_id !== null && reply.firm_user_id === firmUserId);
              return (
                <div key={reply.id} className="flex gap-3 mb-3">
                  <UserAvatar
                    initials={
                      reply.reply_type === "official_firm_response"
                        ? "FR"
                        : (reply.user?.avatar_initials ?? "TR")
                    }
                    size={20}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <div className="flex items-center gap-1">
                        <h5 className="text-xs font-semibold text-slate-900">
                          {reply.reply_type === "official_firm_response"
                            ? (reply.firm_name ?? "Firm")
                            : (reply.user?.display_name ?? "Trader")}
                        </h5>
                        {reply.reply_type === "official_firm_response" ? (
                          <Badge className="inline-flex items-center rounded-full border border-brand-green/20 px-2 py-0.5 text-[10px] text-brand-green bg-brand-green/5">
                            <ShieldCheck size={10} className="mr-1" />
                            Official Firm Response
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-[10px] text-slate-500">
                        {new Date(reply.created_at).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {reply.reply_text}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteReply(reply.id)}
                      className="text-[10px] text-slate-400 hover:text-rose-700"
                    >
                      Delete
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {userId ? (
          <div className="mt-4 border-t border-slate-50 pt-4">
            <form onSubmit={(e) => void handleSubmitReply(e, "trader_reply")} className="space-y-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply…"
                rows={2}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
              />
              <button
                type="submit"
                disabled={!replyText.trim() || submitting}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white bg-brand-green hover:bg-[#166534] disabled:opacity-50"
              >
                {submitting ? "Posting…" : "Post Reply"}
              </button>
            </form>
          </div>
        ) : null}

        {firmUserId ? (
          <div className="mt-4 border-t border-slate-50 pt-4">
            <form onSubmit={(e) => void handleSubmitReply(e, "official_firm_response")} className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Official Firm Response
              </p>
              <textarea
                value={firmReplyText}
                onChange={(e) => setFirmReplyText(e.target.value)}
                placeholder="Respond publicly to this review…"
                rows={2}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
              />
              <button
                type="submit"
                disabled={!firmReplyText.trim() || submitting}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white bg-navy hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? "Posting…" : "Post Official Response"}
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
