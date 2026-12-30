"use server";

import { revalidatePath } from "next/cache";
import { queryDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import {
  getOrCreateUserProfile,
  updateUserDisplayName,
} from "@/lib/reviews-queries";
import { str, int, num, bool } from "@/lib/portal-validation";

export type ReviewActionState = {
  status: "idle" | "success" | "error";
  message: string | null;
};

export const initialReviewState: ReviewActionState = {
  status: "idle",
  message: null,
};

// ============================================================================
// User Profile Management
// ============================================================================

export async function ensureUserProfileAction(formData: FormData): Promise<void> {
  const googleSub = str(formData.get("google_sub"), 100);
  const email = str(formData.get("email"), 200);
  const name = str(formData.get("name"), 100);

  if (!googleSub || !email) {
    throw new Error("Google sub and email are required.");
  }

  await getOrCreateUserProfile({
    googleSub,
    email,
    name: name ?? null,
  });

  revalidatePath("/reviews");
}

export async function updateDisplayNameAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = str(formData.get("user_id"), 100);
    const displayName = str(formData.get("display_name"), 100);

    if (!userId || !displayName) {
      return { status: "error", message: "User ID and display name are required." };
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
    const userId = str(formData.get("user_id"), 100);
    const companyId = str(formData.get("company_id"), 100);
    const overallRating = int(formData.get("overall_rating"));
    const writtenReview = str(formData.get("written_review"), 5000);
    const hasPurchased = str(formData.get("has_purchased_challenge"), 10);
    const hasPassed = str(formData.get("has_passed_challenge"), 20);
    const hasPayout = str(formData.get("has_received_payout"), 20);

    if (!userId || !companyId) {
      return { status: "error", message: "User and firm are required." };
    }
    if (overallRating === null || overallRating < 1 || overallRating > 5) {
      return { status: "error", message: "Overall rating must be between 1 and 5." };
    }
    if (!writtenReview) {
      return { status: "error", message: "Written review is required." };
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

    // Save category ratings if provided
    const categories = [
      "challenge_experience",
      "rules_transparency",
      "customer_support",
      "payout_experience",
      "trading_platform",
    ];
    for (const cat of categories) {
      const rating = int(formData.get(`cat_${cat}`));
      if (rating !== null && rating >= 1 && rating <= 5) {
        await queryDb(
          `insert into public.review_category_ratings (review_id, category, rating)
           values ($1, $2, $3)`,
          [reviewId, cat, rating]
        );
      }
    }

    revalidatePath(`/firms/${companyId}`);
    revalidatePath("/reviews");
    return { status: "success", message: "Review submitted successfully." };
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
    const reviewId = str(formData.get("review_id"), 100);
    const userId = str(formData.get("user_id"), 100);
    const companyId = str(formData.get("company_id"), 100);
    const overallRating = int(formData.get("overall_rating"));
    const writtenReview = str(formData.get("written_review"), 5000);

    if (!reviewId || !userId || !companyId) {
      return { status: "error", message: "Missing required fields." };
    }
    if (overallRating === null || overallRating < 1 || overallRating > 5) {
      return { status: "error", message: "Overall rating must be between 1 and 5." };
    }
    if (!writtenReview) {
      return { status: "error", message: "Written review is required." };
    }

    // Verify ownership
    const ownership = await queryDb<{ id: string }>(
      `select id from public.firm_reviews where id = $1 and user_id = $2 and status = 'active'`,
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

    // Update category ratings - delete and re-insert
    await queryDb(
      `delete from public.review_category_ratings where review_id = $1`,
      [reviewId]
    );
    const categories = [
      "challenge_experience",
      "rules_transparency",
      "customer_support",
      "payout_experience",
      "trading_platform",
    ];
    for (const cat of categories) {
      const rating = int(formData.get(`cat_${cat}`));
      if (rating !== null && rating >= 1 && rating <= 5) {
        await queryDb(
          `insert into public.review_category_ratings (review_id, category, rating)
           values ($1, $2, $3)`,
          [reviewId, cat, rating]
        );
      }
    }

    revalidatePath(`/firms/${companyId}`);
    revalidatePath("/reviews");
    return { status: "success", message: "Review updated." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not update review.",
    };
  }
}

export async function deleteReviewAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const reviewId = str(formData.get("review_id"), 100);
    const userId = str(formData.get("user_id"), 100);
    const companyId = str(formData.get("company_id"), 100);

    if (!reviewId || !userId) {
      return { status: "error", message: "Missing required fields." };
    }

    const ownership = await queryDb<{ id: string }>(
      `select id from public.firm_reviews where id = $1 and user_id = $2 and status = 'active'`,
      [reviewId, userId]
    );
    if (ownership.length === 0) {
      return { status: "error", message: "Review not found or you don't own it." };
    }

    await queryDb(
      `update public.firm_reviews set status = 'hidden_by_admin' where id = $1`,
      [reviewId]
    );
    revalidatePath(`/firms/${companyId}`);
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
// Review Replies
// ============================================================================

export async function submitReplyAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const reviewId = str(formData.get("review_id"), 100);
    const userId = str(formData.get("user_id"), 100);
    const replyText = str(formData.get("reply_text"), 2000);
    const replyType = str(formData.get("reply_type"), 30);

    if (!reviewId || !replyText) {
      return { status: "error", message: "Review and reply text are required." };
    }
    if (replyType !== "trader_reply" && replyType !== "official_firm_response") {
      return { status: "error", message: "Invalid reply type." };
    }

    // Verify the review exists and is active
    const review = await queryDb<{ id: string; company_id: string }>(
      `select id, company_id from public.firm_reviews where id = $1 and status = 'active'`,
      [reviewId]
    );
    if (review.length === 0) {
      return { status: "error", message: "Review not found." };
    }

    if (replyType === "trader_reply") {
      if (!userId) {
        return { status: "error", message: "User ID required for trader reply." };
      }
      await queryDb(
        `insert into public.review_replies
           (review_id, user_id, reply_type, reply_text)
         values ($1, $2, $3, $4)`,
        [reviewId, userId, replyType, replyText]
      );
    } else {
      // Official firm response - verify firm admin owns this company
      const session = await requireFirmDashboardSession();
      const firmCompany = await queryDb<{ id: string }>(
        `select id from public.prop_firm_users where id = $1 and company_id = $2`,
        [session.firmUserId, review[0].company_id]
      );
      if (firmCompany.length === 0) {
        return {
          status: "error",
          message: "You can only respond to reviews for your own firm.",
        };
      }
      await queryDb(
        `insert into public.review_replies
           (review_id, firm_user_id, reply_type, reply_text)
         values ($1, $2, $3, $4)`,
        [reviewId, session.firmUserId, replyType, replyText]
      );
    }

    revalidatePath(`/firms/${review[0].company_id}`);
    revalidatePath("/reviews");
    return { status: "success", message: "Reply posted." };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not post reply.",
    };
  }
}

export async function editReplyAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const replyId = str(formData.get("reply_id"), 100);
    const userId = str(formData.get("user_id"), 100);
    const firmUserId = str(formData.get("firm_user_id"), 100);
    const replyText = str(formData.get("reply_text"), 2000);
    const companyId = str(formData.get("company_id"), 100);

    if (!replyId || !replyText) {
      return { status: "error", message: "Missing required fields." };
    }

    if (firmUserId) {
      // Firm admin editing their own response
      const session = await requireFirmDashboardSession();
      const ownership = await queryDb<{ id: string }>(
        `select rr.id from public.review_replies rr
         join public.prop_firm_users pf on pf.id = rr.firm_user_id
         where rr.id = $1 and rr.firm_user_id = $2 and pf.company_id = $3`,
        [replyId, session.firmUserId, companyId]
      );
      if (ownership.length === 0) {
        return { status: "error", message: "Reply not found or you don't own it." };
      }
    } else if (userId) {
      // Trader editing their own reply
      const ownership = await queryDb<{ id: string }>(
        `select id from public.review_replies where id = $1 and user_id = $2`,
        [replyId, userId]
      );
      if (ownership.length === 0) {
        return { status: "error", message: "Reply not found or you don't own it." };
      }
    } else {
      return { status: "error", message: "No actor identified." };
    }

    await queryDb(
      `update public.review_replies set reply_text = $1, updated_at = now() where id = $2`,
      [replyText, replyId]
    );
    revalidatePath(`/firms/${companyId}`);
    revalidatePath("/reviews");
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
    const userId = str(formData.get("user_id"), 100);
    const firmUserId = str(formData.get("firm_user_id"), 100);
    const companyId = str(formData.get("company_id"), 100);

    if (!replyId) {
      return { status: "error", message: "Missing reply ID." };
    }

    if (firmUserId) {
      const session = await requireFirmDashboardSession();
      const ownership = await queryDb<{ id: string }>(
        `select rr.id from public.review_replies rr
         join public.prop_firm_users pf on pf.id = rr.firm_user_id
         where rr.id = $1 and rr.firm_user_id = $2 and pf.company_id = $3`,
        [replyId, session.firmUserId, companyId]
      );
      if (ownership.length === 0) {
        return { status: "error", message: "Reply not found or you don't own it." };
      }
    } else if (userId) {
      const ownership = await queryDb<{ id: string }>(
        `select id from public.review_replies where id = $1 and user_id = $2`,
        [replyId, userId]
      );
      if (ownership.length === 0) {
        return { status: "error", message: "Reply not found or you don't own it." };
      }
    } else {
      return { status: "error", message: "No actor identified." };
    }

    await queryDb(
      `update public.review_replies set status = 'hidden_by_admin' where id = $1`,
      [replyId]
    );
    revalidatePath(`/firms/${companyId}`);
    revalidatePath("/reviews");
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
    const reviewId = str(formData.get("review_id"), 100);
    const userId = str(formData.get("user_id"), 100);
    const action = str(formData.get("action"), 10);

    if (!reviewId || !userId) {
      return { status: "error", message: "Missing required fields." };
    }
    if (action !== "vote" && action !== "unvote") {
      return { status: "error", message: "Invalid action." };
    }

    // Verify review exists
    const review = await queryDb<{ id: string }>(
      `select id from public.firm_reviews where id = $1 and status = 'active'`,
      [reviewId]
    );
    if (review.length === 0) {
      return { status: "error", message: "Review not found." };
    }

    if (action === "vote") {
      await queryDb(
        `insert into public.review_helpful_votes (review_id, user_id)
         values ($1, $2)`,
        [reviewId, userId]
      );
    } else {
      await queryDb(
        `delete from public.review_helpful_votes where review_id = $1 and user_id = $2`,
        [reviewId, userId]
      );
    }

    revalidatePath(`/firms/${reviewId}`);
    revalidatePath("/reviews");
    return { status: "success", message: action === "vote" ? "Voted helpful." : "Vote removed." };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not process vote.";
    if (msg.includes("unique")) {
      return { status: "error", message: "You have already voted on this review." };
    }
    return { status: "error", message: msg };
  }
}

// ============================================================================
// Payout Proof Submission (Trader)
// ============================================================================

export async function submitPayoutProofAction(
  _prev: ReviewActionState,
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const userId = str(formData.get("user_id"), 100);
    const companyId = str(formData.get("company_id"), 100);
    const programmeId = str(formData.get("programme_id"), 100) || null;
    const accountSize = num(formData.get("account_size"));
    const payoutAmount = num(formData.get("payout_amount"));
    const payoutDate = str(formData.get("payout_date"), 20);
    const processingDays = int(formData.get("processing_days"));
    const paymentMethod = str(formData.get("payment_method"), 30);
    const notes = str(formData.get("notes"), 1000);
    const consentConfirmed = bool(formData.get("consent_confirmed"));

    if (!userId || !companyId) {
      return { status: "error", message: "User and firm are required." };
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
    if (consentConfirmed === null || consentConfirmed === false) {
      return { status: "error", message: "You must consent to publish this payout report." };
    }

    await queryDb<{ id: string }>(
      `insert into public.payout_proof_reports
         (company_id, programme_id, user_id, account_size, payout_amount,
          payout_date, processing_days, payment_method, notes, consent_confirmed)
       values ($1, $2, $3, $4::numeric, $5::numeric, $6::date, $7, $8, $9, $10)
       returning id`,
      [companyId, programmeId, userId, accountSize, payoutAmount, payoutDate,
       processingDays, paymentMethod, notes, consentConfirmed]
    );

    revalidatePath(`/firms/${companyId}`);
    revalidatePath("/reviews");
    return { status: "success", message: "Payout proof submitted for review." };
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
    const reporterUserId = str(formData.get("reporter_user_id"), 100);
    const reviewId = str(formData.get("review_id"), 100) || null;
    const replyId = str(formData.get("reply_id"), 100) || null;
    const reason = str(formData.get("reason"), 30);
    const details = str(formData.get("details"), 1000);

    if (!reporterUserId) {
      return { status: "error", message: "User ID required." };
    }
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
// Admin Moderation Actions
// ============================================================================

export async function approvePayoutProofAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const payoutId = str(formData.get("payout_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!payoutId) throw new Error("Payout proof ID required.");

  await queryDb(
    `update public.payout_proof_reports
     set status = 'verified', public_approval = 'approved',
         reviewed_at = now(), reviewed_by = $1, review_reason = $2
     where id = $3`,
    [admin.user.email, reviewReason, payoutId]
  );

  await queryDb(
    `insert into public.moderation_audit_logs
       (moderator_user_id, moderator_email, action, entity_type, entity_id, reason)
     values ($1, $2, 'approve_payout_proof', 'payout_proof_report', $3, $4)`,
    [admin.user.id, admin.user.email, payoutId, reviewReason]
  );

  revalidatePath("/admin/payout-proofs");
}

export async function rejectPayoutProofAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const payoutId = str(formData.get("payout_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!payoutId || !reviewReason) {
    throw new Error("Payout proof ID and reason required.");
  }

  await queryDb(
    `update public.payout_proof_reports
     set status = 'rejected', public_approval = 'rejected',
         reviewed_at = now(), reviewed_by = $1, review_reason = $2
     where id = $3`,
    [admin.user.email, reviewReason, payoutId]
  );

  await queryDb(
    `insert into public.moderation_audit_logs
       (moderator_user_id, moderator_email, action, entity_type, entity_id, reason)
     values ($1, $2, 'reject_payout_proof', 'payout_proof_report', $3, $4)`,
    [admin.user.id, admin.user.email, payoutId, reviewReason]
  );

  revalidatePath("/admin/payout-proofs");
}

export async function requestMoreInfoPayoutProofAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const payoutId = str(formData.get("payout_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!payoutId || !reviewReason) {
    throw new Error("Payout proof ID and reason required.");
  }

  await queryDb(
    `update public.payout_proof_reports
     set status = 'needs_more_information', public_approval = 'rejected',
         reviewed_at = now(), reviewed_by = $1, review_reason = $2
     where id = $3`,
    [admin.user.email, reviewReason, payoutId]
  );

  await queryDb(
    `insert into public.moderation_audit_logs
       (moderator_user_id, moderator_email, action, entity_type, entity_id, reason)
     values ($1, $2, 'request_more_info_payout', 'payout_proof_report', $3, $4)`,
    [admin.user.id, admin.user.email, payoutId, reviewReason]
  );

  revalidatePath("/admin/payout-proofs");
}

export async function hideReviewAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const reviewId = str(formData.get("review_id"), 100);
  const reviewReason = str(formData.get("review_reason"), 500);

  if (!reviewId || !reviewReason) {
    throw new Error("Review ID and reason required.");
  }

  await queryDb(
    `update public.firm_reviews
     set status = 'hidden_by_admin'
     where id = $1`,
    [reviewId]
  );

  await queryDb(
    `update public.content_reports
     set status = 'reviewed'
     where review_id = $1`,
    [reviewId]
  );

  await queryDb(
    `insert into public.moderation_audit_logs
       (moderator_user_id, moderator_email, action, entity_type, entity_id, reason)
     values ($1, $2, 'hide_review', 'firm_review', $3, $4)`,
    [admin.user.id, admin.user.email, reviewId, reviewReason]
  );

  revalidatePath("/admin/reviews");
}

export async function restoreReviewAction(
  formData: FormData
): Promise<void> {
  const admin = await requireAdmin();
  const reviewId = str(formData.get("review_id"), 100);

  if (!reviewId) throw new Error("Review ID required.");

  await queryDb(
    `update public.firm_reviews
     set status = 'active'
     where id = $1`,
    [reviewId]
  );

  await queryDb(
    `insert into public.moderation_audit_logs
       (moderator_user_id, moderator_email, action, entity_type, entity_id)
     values ($1, $2, 'restore_review', 'firm_review', $3)`,
    [admin.user.id, admin.user.email, reviewId]
  );

  revalidatePath("/admin/reviews");
}
