"use server";

import { revalidatePath } from "next/cache";
import { queryDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { getFirmReviewerSession, getReviewsSession } from "@/lib/reviews-auth";
import { getCompanySlugById, updateUserDisplayName } from "@/lib/reviews-queries";
import { str, int, num, bool, isUuid } from "@/lib/portal-validation";
import type { ReviewActionState } from "@/lib/review-action-types";

const CATEGORIES = [
  "challenge_experience",
  "rules_transparency",
  "customer_support",
  "payout_experience",
  "trading_platform",
] as const;

async function requireTraderProfileId(): Promise<string> {
  const session = await getReviewsSession();
  if (!session.authorized) {
    throw new Error("Please sign in with Google to continue.");
  }
  return session.profileId;
}

async function revalidateFirm(companyId: string): Promise<void> {
  const slug = await getCompanySlugById(companyId);
  if (slug) revalidatePath(`/firms/${slug}`);
  revalidatePath("/reviews");
}

export async function ensureUserProfileAction(): Promise<void> {
  await requireTraderProfileId();
}

export async function updateDisplayNameAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const displayName = str(formData.get("display_name"), 60);

    if (!displayName || displayName.length < 2) {
      return { status: "error", message: "Enter a display name of at least 2 characters." };
    }

    await updateUserDisplayName(userId, displayName);
    revalidatePath("/reviews");
    return { status: "success", message: "Display name updated." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not update display name.",
    };
  }
}

// ============================================================================
// Review Submission
// ============================================================================

export async function submitReviewAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const companyId = str(formData.get("company_id"), 100);
    const overallRating = int(formData.get("overall_rating"));
    const writtenReview = str(formData.get("written_review"), 5000);
    const hasPurchased = str(formData.get("has_purchased_challenge"), 10);
    const hasPassed = str(formData.get("has_passed_challenge"), 20);
    const hasPayout = str(formData.get("has_received_payout"), 20);

    if (!isUuid(companyId)) {
      return { status: "error", message: "Select a trading firm." };
    }
    if (overallRating === null || overallRating < 1 || overallRating > 5) {
      return { status: "error", message: "Overall rating must be between 1 and 5." };
    }
    if (!writtenReview || writtenReview.length < 10) {
      return { status: "error", message: "Write at least 10 characters about your experience." };
    }

    const firm = await queryDb<{ id: string }>(
      `select id from public.companies where id = $1`,
      [companyId]
    );
    if (firm.length === 0) {
      return { status: "error", message: "Trading firm not found." };
    }

    // Rate limiting: max 3 reviews per user per firm per day
    const recentCount = await queryDb<{ count: string }>(
      `select count(*)::int as count from public.firm_reviews
       where user_id = $1 and company_id = $2
         and created_at > now() - interval '24 hours'`,
      [userId, companyId]
    );
    if (Number(recentCount[0]?.count ?? 0) >= 3) {
      return {
        status: "error",
        message: "You can submit up to 3 reviews per firm per day.",
      };
    }

    const inserted = await queryDb<{ id: string }>(
      `insert into public.firm_reviews
         (company_id, user_id, overall_rating, written_review,
          has_purchased_challenge, has_passed_challenge, has_received_payout)
       values ($1, $2, $3, $4, $5, $6, $7)
       returning id`,
      [companyId, userId, overallRating, writtenReview, hasPurchased, hasPassed, hasPayout]
    );

    const reviewId = inserted[0].id;

    for (const cat of CATEGORIES) {
      const rating = int(formData.get(`cat_${cat}`));
      if (rating !== null && rating >= 1 && rating <= 5) {
        await queryDb(
          `insert into public.review_category_ratings (review_id, category, rating)
           values ($1, $2, $3)`,
          [reviewId, cat, rating]
        );
      }
    }

    await revalidateFirm(companyId);
    return {
      status: "success",
      message: "Review submitted successfully.",
      reviewId,
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit review.",
    };
  }
}

export async function editReviewAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const reviewId = str(formData.get("review_id"), 100);
    const overallRating = int(formData.get("overall_rating"));
    const writtenReview = str(formData.get("written_review"), 5000);

    if (!isUuid(reviewId)) {
      return { status: "error", message: "Missing required fields." };
    }
    if (overallRating === null || overallRating < 1 || overallRating > 5) {
      return { status: "error", message: "Overall rating must be between 1 and 5." };
    }
    if (!writtenReview || writtenReview.length < 10) {
      return { status: "error", message: "Write at least 10 characters about your experience." };
    }

    const ownership = await queryDb<{ id: string; company_id: string }>(
      `select id, company_id from public.firm_reviews
       where id = $1 and user_id = $2 and status = 'active'`,
      [reviewId, userId]
    );
    if (ownership.length === 0) {
      return { status: "error", message: "Review not found or you don't own it." };
    }

    await queryDb(
      `update public.firm_reviews
       set overall_rating = $1, written_review = $2, updated_at = now()
       where id = $3`,
      [overallRating, writtenReview, reviewId]
    );

    await queryDb(
      `delete from public.review_category_ratings where review_id = $1`,
      [reviewId]
    );
    for (const cat of CATEGORIES) {
      const rating = int(formData.get(`cat_${cat}`));
      if (rating !== null && rating >= 1 && rating <= 5) {
        await queryDb(
          `insert into public.review_category_ratings (review_id, category, rating)
           values ($1, $2, $3)`,
          [reviewId, cat, rating]
        );
      }
    }

    await revalidateFirm(ownership[0].company_id);
    return { status: "success", message: "Review updated." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not update review.",
    };
  }
}

// ============================================================================
// Trader response to moderator requests on their payout proof reports
// ============================================================================

export async function respondToPayoutRequestAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const payoutId = str(formData.get("payout_id"), 100);
    const responseNote = str(formData.get("response_note"), 2000);

    if (!isUuid(payoutId) || !responseNote || responseNote.length < 5) {
      return {
        status: "error",
        message: "Write at least 5 characters in your response.",
      };
    }

    const ownership = await queryDb<{ company_id: string }>(
      `select company_id from public.payout_proof_reports
       where id = $1 and user_id = $2 and status = 'needs_more_information'`,
      [payoutId, userId]
    );
    if (ownership.length === 0) {
      return {
        status: "error",
        message: "Report not found or not awaiting your response.",
      };
    }

    await queryDb(
      `update public.payout_proof_reports
       set trader_response_note = $1, trader_responded_at = now(),
           status = 'pending_review'
       where id = $2`,
      [responseNote, payoutId]
    );

    await revalidateFirm(ownership[0].company_id);
    revalidatePath("/reviews");
    revalidatePath("/admin/payout-proofs");
    return { status: "success", message: "Response sent for review." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not send response.",
    };
  }
}

export async function deleteReviewAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const reviewId = str(formData.get("review_id"), 100);

    if (!isUuid(reviewId)) {
      return { status: "error", message: "Missing required fields." };
    }

    const ownership = await queryDb<{ id: string; company_id: string }>(
      `select id, company_id from public.firm_reviews
       where id = $1 and user_id = $2 and status = 'active'`,
      [reviewId, userId]
    );
    if (ownership.length === 0) {
      return { status: "error", message: "Review not found or you don't own it." };
    }

    await queryDb(
      `update public.firm_reviews set status = 'deleted_by_user', updated_at = now() where id = $1`,
      [reviewId]
    );
    await revalidateFirm(ownership[0].company_id);
    revalidatePath("/reviews");
    return { status: "success", message: "Review deleted." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not delete review.",
    };
  }
}

// ============================================================================
// Review Replies (trader replies + official firm responses, one level deep)
// ============================================================================

export async function submitReplyAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const reviewId = str(formData.get("review_id"), 100);
    const replyText = str(formData.get("reply_text"), 2000);
    const replyType = str(formData.get("reply_type"), 30);

    if (!isUuid(reviewId) || !replyText) {
      return { status: "error", message: "Review and reply text are required." };
    }
    if (replyType !== "trader_reply" && replyType !== "official_firm_response") {
      return { status: "error", message: "Invalid reply type." };
    }

    const review = await queryDb<{ id: string; company_id: string }>(
      `select id, company_id from public.firm_reviews where id = $1 and status = 'active'`,
      [reviewId]
    );
    if (review.length === 0) {
      return { status: "error", message: "Review not found." };
    }

    if (replyType === "trader_reply") {
      const userId = await requireTraderProfileId();
      await queryDb(
        `insert into public.review_replies
           (review_id, user_id, reply_type, reply_text)
         values ($1, $2, $3, $4)`,
        [reviewId, userId, replyType, replyText]
      );
    } else {
      const firmSession = await getFirmReviewerSession();
      if (!firmSession) {
        return { status: "error", message: "Firm sign-in required." };
      }
      if (firmSession.companyId !== review[0].company_id) {
        return {
          status: "error",
          message: "You can only respond to reviews for your own firm.",
        };
      }
      await queryDb(
        `insert into public.review_replies
           (review_id, firm_user_id, reply_type, reply_text)
         values ($1, $2, $3, $4)`,
        [reviewId, firmSession.firmUserId, replyType, replyText]
      );
    }

    await revalidateFirm(review[0].company_id);
    return { status: "success", message: "Reply posted." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not post reply.",
    };
  }
}

async function getReplyOwnership(replyId: string): Promise<
  | { companyId: string; replyType: string }
  | null
> {
  const rows = await queryDb<{ company_id: string; reply_type: string }>(
    `select fr.company_id, rr.reply_type
     from public.review_replies rr
     join public.firm_reviews fr on fr.id = rr.review_id
     where rr.id = $1 and rr.status = 'active'`,
    [replyId]
  );
  return rows[0]
    ? { companyId: rows[0].company_id, replyType: rows[0].reply_type }
    : null;
}

export async function editReplyAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const replyId = str(formData.get("reply_id"), 100);
    const replyText = str(formData.get("reply_text"), 2000);

    if (!isUuid(replyId) || !replyText) {
      return { status: "error", message: "Missing required fields." };
    }

    const ownership = await getReplyOwnership(replyId);
    if (!ownership) {
      return { status: "error", message: "Reply not found." };
    }

    if (ownership.replyType === "official_firm_response") {
      const firmSession = await getFirmReviewerSession();
      if (!firmSession || firmSession.companyId !== ownership.companyId) {
        return { status: "error", message: "You don't own this response." };
      }
      const matches = await queryDb<{ id: string }>(
        `select id from public.review_replies where id = $1 and firm_user_id = $2`,
        [replyId, firmSession.firmUserId]
      );
      if (matches.length === 0) {
        return { status: "error", message: "You don't own this response." };
      }
    } else {
      const userId = await requireTraderProfileId();
      const matches = await queryDb<{ id: string }>(
        `select id from public.review_replies where id = $1 and user_id = $2`,
        [replyId, userId]
      );
      if (matches.length === 0) {
        return { status: "error", message: "You don't own this reply." };
      }
    }

    await queryDb(
      `update public.review_replies set reply_text = $1, updated_at = now() where id = $2`,
      [replyText, replyId]
    );
    await revalidateFirm(ownership.companyId);
    return { status: "success", message: "Reply updated." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not update reply.",
    };
  }
}

export async function deleteReplyAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const replyId = str(formData.get("reply_id"), 100);
    if (!isUuid(replyId)) {
      return { status: "error", message: "Missing reply ID." };
    }

    const ownership = await getReplyOwnership(replyId);
    if (!ownership) {
      return { status: "error", message: "Reply not found." };
    }

    if (ownership.replyType === "official_firm_response") {
      const firmSession = await getFirmReviewerSession();
      if (!firmSession || firmSession.companyId !== ownership.companyId) {
        return { status: "error", message: "You don't own this response." };
      }
      const matches = await queryDb<{ id: string }>(
        `select id from public.review_replies where id = $1 and firm_user_id = $2`,
        [replyId, firmSession.firmUserId]
      );
      if (matches.length === 0) {
        return { status: "error", message: "You don't own this response." };
      }
    } else {
      const userId = await requireTraderProfileId();
      const matches = await queryDb<{ id: string }>(
        `select id from public.review_replies where id = $1 and user_id = $2`,
        [replyId, userId]
      );
      if (matches.length === 0) {
        return { status: "error", message: "You don't own this reply." };
      }
    }

    await queryDb(
      `update public.review_replies set status = 'hidden_by_admin' where id = $1`,
      [replyId]
    );
    await revalidateFirm(ownership.companyId);
    return { status: "success", message: "Reply deleted." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not delete reply.",
    };
  }
}

// ============================================================================
// Helpful Votes
// ============================================================================

export async function voteHelpfulAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const reviewId = str(formData.get("review_id"), 100);
    const action = str(formData.get("action"), 10);

    if (!isUuid(reviewId)) {
      return { status: "error", message: "Missing required fields." };
    }
    if (action !== "vote" && action !== "unvote") {
      return { status: "error", message: "Invalid action." };
    }

    const review = await queryDb<{ id: string; company_id: string }>(
      `select id, company_id from public.firm_reviews where id = $1 and status = 'active'`,
      [reviewId]
    );
    if (review.length === 0) {
      return { status: "error", message: "Review not found." };
    }

    if (action === "vote") {
      await queryDb(
        `insert into public.review_helpful_votes (review_id, user_id)
         values ($1, $2)
         on conflict (review_id, user_id) do nothing`,
        [reviewId, userId]
      );
    } else {
      await queryDb(
        `delete from public.review_helpful_votes where review_id = $1 and user_id = $2`,
        [reviewId, userId]
      );
    }

    await revalidateFirm(review[0].company_id);
    return { status: "success", message: action === "vote" ? "Voted helpful." : "Vote removed." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not process vote.",
    };
  }
}

// ============================================================================
// Payout Proof Submission (Trader, separate from firm-reported payouts)
// ============================================================================

export async function submitPayoutProofAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = await requireTraderProfileId();
    const companyId = str(formData.get("company_id"), 100);
    const programmeId = str(formData.get("programme_id"), 100) || null;
    const accountSize = num(formData.get("account_size"));
    const payoutAmount = num(formData.get("payout_amount"));
    const payoutDate = str(formData.get("payout_date"), 20);
    const processingDays = int(formData.get("processing_days"));
    const paymentMethod = str(formData.get("payment_method"), 30);
    const notes = str(formData.get("notes"), 1000);
    const consentConfirmed = bool(formData.get("consent_confirmed"));
    const publishApproval = bool(formData.get("publish_publicly"));

    if (!isUuid(companyId)) {
      return { status: "error", message: "Select a trading firm." };
    }
    if (accountSize === null || accountSize <= 0) {
      return { status: "error", message: "Valid account size required." };
    }
    if (payoutAmount === null || payoutAmount < 0) {
      return { status: "error", message: "Valid payout amount required." };
    }
    if (!payoutDate) {
      return { status: "error", message: "Payout date is required." };
    }
    if (paymentMethod && !["bank_transfer", "upi", "other"].includes(paymentMethod)) {
      return { status: "error", message: "Invalid payment method." };
    }
    if (consentConfirmed !== true) {
      return { status: "error", message: "You must consent to submit this payout report." };
    }

    const inserted = await queryDb<{ id: string }>(
      `insert into public.payout_proof_reports
         (company_id, programme_id, user_id, account_size, payout_amount,
          payout_date, processing_days, payment_method, notes, consent_confirmed,
          public_approval)
       values ($1, $2, $3, $4::numeric, $5::numeric, $6::date, $7, $8, $9, $10, $11)
       returning id`,
      [companyId, programmeId, userId, accountSize, payoutAmount, payoutDate,
       processingDays, paymentMethod, notes, consentConfirmed,
       publishApproval === true ? "pending" : "not_requested"]
    );

    await revalidateFirm(companyId);
    return {
      status: "success",
      message: "Payout proof submitted for review.",
      payoutId: inserted[0].id,
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit payout proof.",
    };
  }
}

// ============================================================================
// Content Reports
// ============================================================================

export async function reportContentAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const reporterUserId = await requireTraderProfileId();
    const reviewId = str(formData.get("review_id"), 100) || null;
    const replyId = str(formData.get("reply_id"), 100) || null;
    const reason = str(formData.get("reason"), 30);
    const details = str(formData.get("details"), 1000);

    if (!reviewId && !replyId) {
      return { status: "error", message: "Review or reply ID required." };
    }
    if (!reason || !["spam", "offensive", "fake", "other"].includes(reason)) {
      return { status: "error", message: "Valid reason required." };
    }

    await queryDb(
      `insert into public.content_reports
         (reporter_user_id, review_id, reply_id, reason, details)
       values ($1, $2, $3, $4, $5)`,
      [reporterUserId, reviewId, replyId, reason, details]
    );

    revalidatePath("/reviews");
    return { status: "success", message: "Report submitted." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit report.",
    };
  }
}

// ============================================================================
// Super Admin Moderation Actions
// ============================================================================

async function auditModeration(input: {
  admin: { user: { id: string; email: string } };
  action: string;
  entityType: string;
  entityId: string;
  reason?: string | null;
}): Promise<void> {
  await queryDb(
    `insert into public.moderation_audit_logs
       (moderator_user_id, moderator_email, action, entity_type, entity_id, reason)
     values ($1, $2, $3, $4, $5, $6)`,
    [input.admin.user.id, input.admin.user.email, input.action,
     input.entityType, input.entityId, input.reason ?? null]
  );
}

export async function approvePayoutProofAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const payoutId = str(formData.get("payout_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!isUuid(payoutId) || !reviewReason) {
    throw new Error("Payout proof ID and reason required.");
  }

  const rows = await queryDb<{ company_id: string }>(
    `update public.payout_proof_reports
     set status = 'verified', public_approval = 'approved',
         reviewed_at = now(), reviewed_by = $1, review_reason = $2
     where id = $3
     returning company_id`,
    [admin.user.email, reviewReason, payoutId]
  );
  if (rows.length === 0) throw new Error("Payout proof not found.");

  await auditModeration({
    admin,
    action: "approve_payout_proof",
    entityType: "payout_proof_report",
    entityId: payoutId,
    reason: reviewReason,
  });

  await revalidateFirm(rows[0].company_id);
  revalidatePath("/admin/payout-proofs");
}

export async function rejectPayoutProofAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const payoutId = str(formData.get("payout_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!isUuid(payoutId) || !reviewReason) {
    throw new Error("Payout proof ID and reason required.");
  }

  const rows = await queryDb<{ company_id: string }>(
    `update public.payout_proof_reports
     set status = 'rejected', public_approval = 'rejected',
         reviewed_at = now(), reviewed_by = $1, review_reason = $2
     where id = $3
     returning company_id`,
    [admin.user.email, reviewReason, payoutId]
  );
  if (rows.length === 0) throw new Error("Payout proof not found.");

  await auditModeration({
    admin,
    action: "reject_payout_proof",
    entityType: "payout_proof_report",
    entityId: payoutId,
    reason: reviewReason,
  });

  await revalidateFirm(rows[0].company_id);
  revalidatePath("/admin/payout-proofs");
}

export async function requestMoreInfoPayoutProofAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const payoutId = str(formData.get("payout_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!isUuid(payoutId) || !reviewReason) {
    throw new Error("Payout proof ID and reason required.");
  }

  const rows = await queryDb<{ company_id: string }>(
    `update public.payout_proof_reports
     set status = 'needs_more_information', public_approval = 'rejected',
         reviewed_at = now(), reviewed_by = $1, review_reason = $2,
         moderator_request_note = $2, trader_response_note = null, trader_responded_at = null
     where id = $3
     returning company_id`,
    [admin.user.email, reviewReason, payoutId]
  );
  if (rows.length === 0) throw new Error("Payout proof not found.");

  await auditModeration({
    admin,
    action: "request_more_info_payout",
    entityType: "payout_proof_report",
    entityId: payoutId,
    reason: reviewReason,
  });

  await revalidateFirm(rows[0].company_id);
  revalidatePath("/admin/payout-proofs");
}

export async function hideReviewAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const reviewId = str(formData.get("review_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!isUuid(reviewId) || !reviewReason) {
    throw new Error("Review ID and reason required.");
  }

  const rows = await queryDb<{ company_id: string }>(
    `update public.firm_reviews
     set status = 'hidden_by_admin'
     where id = $1
     returning company_id`,
    [reviewId]
  );
  if (rows.length === 0) throw new Error("Review not found.");

  await queryDb(
    `update public.content_reports
     set status = 'reviewed'
     where review_id = $1 and status = 'pending'`,
    [reviewId]
  );

  await auditModeration({
    admin,
    action: "hide_review",
    entityType: "firm_review",
    entityId: reviewId,
    reason: reviewReason,
  });

  await revalidateFirm(rows[0].company_id);
  revalidatePath("/admin/reviews");
}

export async function restoreReviewAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const reviewId = str(formData.get("review_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500) ?? "Restored by administrator.";

  if (!isUuid(reviewId)) throw new Error("Review ID required.");

  const rows = await queryDb<{ company_id: string }>(
    `update public.firm_reviews
     set status = 'active'
     where id = $1
     returning company_id`,
    [reviewId]
  );
  if (rows.length === 0) throw new Error("Review not found.");

  await auditModeration({
    admin,
    action: "restore_review",
    entityType: "firm_review",
    entityId: reviewId,
    reason: reviewReason,
  });

  await revalidateFirm(rows[0].company_id);
  revalidatePath("/admin/reviews");
}

export async function hideReplyAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const replyId = str(formData.get("reply_id"), 100);
  const reason = str(formData.get("review_reason"), 500);
  if (!isUuid(replyId) || !reason) {
    throw new Error("Reply ID and reason required.");
  }

  const ownership = await getReplyOwnership(replyId);
  if (!ownership) throw new Error("Reply not found.");

  await queryDb(
    `update public.review_replies set status = 'hidden_by_admin' where id = $1`,
    [replyId]
  );
  await queryDb(
    `update public.content_reports set status = 'reviewed'
     where reply_id = $1 and status = 'pending'`,
    [replyId]
  );
  await auditModeration({
    admin,
    action: "hide_reply",
    entityType: "review_reply",
    entityId: replyId,
    reason,
  });
  await revalidateFirm(ownership.companyId);
  revalidatePath("/admin/reviews");
}

export async function resolveContentReportAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const reportId = str(formData.get("report_id"), 100);
  const reason = str(formData.get("review_reason"), 500);
  if (!isUuid(reportId) || !reason) {
    throw new Error("Report ID and reason required.");
  }

  const rows = await queryDb<{ id: string }>(
    `update public.content_reports
     set status = 'dismissed'
     where id = $1 and status = 'pending'
     returning id`,
    [reportId]
  );
  if (rows.length === 0) throw new Error("Report not found.");

  await auditModeration({
    admin,
    action: "dismiss_content_report",
    entityType: "content_report",
    entityId: reportId,
    reason,
  });
  revalidatePath("/admin/reviews");
}
