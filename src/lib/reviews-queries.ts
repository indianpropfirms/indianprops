import "server-only";
import { queryDb } from "@/lib/db";

export type UserProfile = {
  id: string;
  google_sub: string;
  email: string;
  display_name: string;
  avatar_initials: string;
  public_username: string | null;
  created_at: string;
  updated_at: string;
};

export type FirmReview = {
  id: string;
  company_id: string;
  user_id: string;
  overall_rating: number;
  written_review: string;
  has_purchased_challenge: string | null;
  has_passed_challenge: string | null;
  has_received_payout: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  user?: {
    display_name: string;
    avatar_initials: string;
    public_username?: string | null;
  } | null;
  category_ratings?: ReviewCategoryRating[];
  replies?: ReviewReply[];
  images?: { id: string }[];
  helpful_count?: number;
  user_has_voted_helpful?: boolean;
  company_name?: string;
  company_slug?: string;
};

export type ReviewCategoryRating = {
  id: string;
  review_id: string;
  category: string;
  rating: number;
  created_at: string;
};

export type ReviewReply = {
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
  firm_name: string | null;
};

export type PayoutProofReport = {
  id: string;
  company_id: string;
  programme_id: string | null;
  user_id: string;
  account_size: number;
  payout_amount: number;
  payout_date: string;
  processing_days: number | null;
  payment_method: string | null;
  notes: string | null;
  status: string;
  public_approval: string;
  consent_confirmed: boolean;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  review_reason: string | null;
  moderator_request_note?: string | null;
  trader_response_note?: string | null;
  trader_responded_at?: string | null;
  user?: UserProfile;
  programme_name?: string;
  company_name?: string;
};

export type ReviewStats = {
  total_reviews: number;
  average_rating: number | null;
  rating_distribution: Record<string, number>;
  total_replies: number;
  firm_response_count: number;
  firm_response_rate: number | null;
};

/**
 * Get or create a user profile from Google OAuth data.
 * Called after successful Google sign-in.
 */
export async function getOrCreateUserProfile(input: {
  googleSub: string;
  email: string;
  name: string | null;
}): Promise<UserProfile> {
  const existing = await queryDb<UserProfile>(
    `select id, google_sub, email, display_name, avatar_initials,
            public_username, created_at::text, updated_at::text
     from public.review_user_profiles
     where google_sub = $1
     limit 1`,
    [input.googleSub]
  );

  if (existing.length > 0) {
    return existing[0];
  }

  const displayName = input.name || input.email.split("@")[0] || "Trader";
  const initials = displayName
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const created = await queryDb<UserProfile>(
    `insert into public.review_user_profiles
       (google_sub, email, display_name, avatar_initials)
     values ($1, $2, $3, $4)
     returning id, google_sub, email, display_name, avatar_initials,
              public_username, created_at::text, updated_at::text`,
    [input.googleSub, input.email, displayName, initials]
  );

  return created[0];
}

/**
 * Get user profile by Google sub.
 */
export async function getUserProfileByGoogleSub(
  googleSub: string
): Promise<UserProfile | null> {
  const rows = await queryDb<UserProfile>(
    `select id, google_sub, email, display_name, avatar_initials,
            public_username, created_at::text, updated_at::text
     from public.review_user_profiles
     where google_sub = $1
     limit 1`,
    [googleSub]
  );
  return rows[0] ?? null;
}

/**
 * Get user profile by ID.
 */
export async function getUserProfileById(userId: string): Promise<UserProfile | null> {
  const rows = await queryDb<UserProfile>(
    `select id, google_sub, email, display_name, avatar_initials,
            public_username, created_at::text, updated_at::text
     from public.review_user_profiles
     where id = $1
     limit 1`,
    [userId]
  );
  return rows[0] ?? null;
}

/**
 * Get a trader's public profile by their URL-safe username (slug) with a
 * display-name fallback for older links.
 */
export async function getUserProfileByUsername(
  username: string
): Promise<UserProfile | null> {
  const slug = username.toLowerCase().replace(/\s+/g, "-");
  const rows = await queryDb<UserProfile>(
    `select id, google_sub, email, display_name, avatar_initials,
            public_username, created_at::text, updated_at::text
     from public.review_user_profiles
     where public_username = $1
        or (public_username is null and display_name = $2)
     limit 1`,
    [slug, username]
  );
  return rows[0] ?? null;
}

/**
 * Update user display name.
 */
export async function updateUserDisplayName(
  userId: string,
  displayName: string
): Promise<void> {
  const initials = displayName
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .join("")
    .toUpperCase()
    .slice(0, 2);

  await queryDb(
    `update public.review_user_profiles
     set display_name = $1, avatar_initials = $2, updated_at = now()
     where id = $3`,
    [displayName, initials, userId]
  );
}

/**
 * Get all active reviews for a firm, with optional sorting.
 */
export async function getReviewsForFirm(
  companyId: string,
  sortBy: string = "newest",
  viewerUserId: string | null = null
): Promise<FirmReview[]> {
  const orderBy =
    sortBy === "highest"
      ? "overall_rating desc, created_at desc"
      : sortBy === "lowest"
        ? "overall_rating asc, created_at desc"
        : sortBy === "helpful"
          ? "helpful_count desc, created_at desc"
          : "created_at desc";

  const reviews = await queryDb<{
    id: string;
    company_id: string;
    user_id: string;
    overall_rating: number;
    written_review: string;
    has_purchased_challenge: string | null;
    has_passed_challenge: string | null;
    has_received_payout: string | null;
    status: string;
    created_at: string;
    updated_at: string;
    helpful_count_str: string;
    display_name: string;
    avatar_initials: string;
    public_username: string | null;
    user_has_voted: boolean;
  }>(
    `select
       r.id, r.company_id, r.user_id, r.overall_rating, r.written_review,
       r.has_purchased_challenge, r.has_passed_challenge, r.has_received_payout,
       r.status, r.created_at::text, r.updated_at::text,
       coalesce(hv.helpful_count, 0) as helpful_count_str,
       u.display_name, u.avatar_initials,
       exists (
         select 1 from public.review_helpful_votes v
         where v.review_id = r.id and v.user_id = $2
       ) as user_has_voted
     from public.firm_reviews r
     join public.review_user_profiles u on u.id = r.user_id
     left join (
       select review_id, count(*)::int as helpful_count
       from public.review_helpful_votes
       group by review_id
     ) hv on hv.review_id = r.id
     where r.company_id = $1 and r.status = 'active'
     order by ${orderBy}`,
    [companyId, viewerUserId]
  );

  // Enrich with category ratings and replies; never expose private profile fields.
  const enriched = await Promise.all(
    reviews.map(async (r) => {
      const [cats, replies, images] = await Promise.all([
        getCategoryRatingsForReview(r.id),
        getRepliesForReview(r.id),
        getImagesForReview(r.id),
      ]);
      return {
        id: r.id,
        company_id: r.company_id,
        user_id: r.user_id,
        overall_rating: r.overall_rating,
        written_review: r.written_review,
        has_purchased_challenge: r.has_purchased_challenge,
        has_passed_challenge: r.has_passed_challenge,
        has_received_payout: r.has_received_payout,
        status: r.status,
        created_at: r.created_at,
        updated_at: r.updated_at,
        category_ratings: cats,
        replies,
        images,
        helpful_count: Number(r.helpful_count_str),
        user_has_voted_helpful: Boolean(r.user_has_voted),
        user: {
          display_name: r.display_name,
          avatar_initials: r.avatar_initials,
          public_username: r.public_username,
        },
      };
    })
  );

  return enriched;
}

/**
 * Get category ratings for a review.
 */
async function getCategoryRatingsForReview(reviewId: string): Promise<ReviewCategoryRating[]> {
  return queryDb<ReviewCategoryRating>(
    `select id, review_id, category, rating, created_at::text
     from public.review_category_ratings
     where review_id = $1
     order by category asc`,
    [reviewId]
  );
}

/**
 * Get privacy-safe review image references (storage paths are never exposed).
 */
async function getImagesForReview(reviewId: string): Promise<{ id: string }[]> {
  return queryDb<{ id: string }>(
    `select id from public.review_images
     where review_id = $1
     order by uploaded_at asc`,
    [reviewId]
  );
}

/**
 * Get replies for a review.
 */
async function getRepliesForReview(reviewId: string): Promise<ReviewReply[]> {
  const replies = await queryDb<{
    id: string;
    review_id: string;
    user_id: string | null;
    firm_user_id: string | null;
    reply_type: string;
    reply_text: string;
    status: string;
    created_at: string;
    updated_at: string;
    firm_name: string | null;
    display_name: string | null;
    avatar_initials: string | null;
    public_username: string | null;
  }>(
    `select
       rr.id, rr.review_id, rr.user_id, rr.firm_user_id, rr.reply_type,
       rr.reply_text, rr.status, rr.created_at::text, rr.updated_at::text,
       c.name as firm_name, u.display_name, u.avatar_initials, u.public_username
     from public.review_replies rr
     left join public.review_user_profiles u on u.id = rr.user_id
     left join public.prop_firm_users pf on pf.id = rr.firm_user_id
     left join public.companies c on c.id = pf.company_id
     where rr.review_id = $1 and rr.status = 'active'
     order by rr.created_at asc`,
    [reviewId]
  );

  return replies.map((r) => ({
    id: r.id,
    review_id: r.review_id,
    user_id: r.user_id,
    firm_user_id: r.firm_user_id,
    reply_type: r.reply_type,
    reply_text: r.reply_text,
    status: r.status,
    created_at: r.created_at,
    updated_at: r.updated_at,
    user: r.user_id
      ? {
          display_name: r.display_name ?? "Trader",
          avatar_initials: r.avatar_initials ?? "TR",
          public_username: r.public_username ?? null,
        }
      : undefined,
    firm_name: r.firm_name,
  }));
}

/**
 * Get review statistics for a firm.
 */
export async function getReviewStats(companyId: string): Promise<ReviewStats> {
  const rows = await queryDb<{
    total_reviews: string;
    average_rating: string | null;
    rating_1: string;
    rating_2: string;
    rating_3: string;
    rating_4: string;
    rating_5: string;
    total_replies: string;
    firm_response_count: string;
  }>(
    `select
       count(*)::int as total_reviews,
       round(avg(overall_rating)::numeric, 2)::text as average_rating,
       count(*) filter (where overall_rating = 1)::int as rating_1,
       count(*) filter (where overall_rating = 2)::int as rating_2,
       count(*) filter (where overall_rating = 3)::int as rating_3,
       count(*) filter (where overall_rating = 4)::int as rating_4,
       count(*) filter (where overall_rating = 5)::int as rating_5,
       (select count(*)::int from public.review_replies rr
        join public.firm_reviews fr on fr.id = rr.review_id
        where fr.company_id = $1 and rr.status = 'active') as total_replies,
       (select count(*)::int from public.review_replies rr
        join public.firm_reviews fr on fr.id = rr.review_id
        where fr.company_id = $1 and rr.reply_type = 'official_firm_response'
          and rr.status = 'active') as firm_response_count
     from public.firm_reviews
     where company_id = $1 and status = 'active'`,
    [companyId]
  );

  const row = rows[0];
  const total = Number(row?.total_reviews ?? 0);
  const firmResponseCount = Number(row?.firm_response_count ?? 0);

  return {
    total_reviews: total,
    average_rating: row?.average_rating ? Number(row.average_rating) : null,
    rating_distribution: {
      "1": Number(row?.rating_1 ?? 0),
      "2": Number(row?.rating_2 ?? 0),
      "3": Number(row?.rating_3 ?? 0),
      "4": Number(row?.rating_4 ?? 0),
      "5": Number(row?.rating_5 ?? 0),
    },
    total_replies: Number(row?.total_replies ?? 0),
    firm_response_count: firmResponseCount,
    firm_response_rate:
      total > 0 ? Math.round((firmResponseCount / total) * 100) : null,
  };
}

/**
 * Get reviews submitted by a specific user (their own dashboard view).
 * Includes the author's own profile info and real category ratings.
 */
export async function getReviewsByUser(userId: string): Promise<FirmReview[]> {
  const reviews = await queryDb<
    FirmReview & {
      company_name: string;
      company_slug: string;
      helpful_count_str: string;
      display_name: string;
      avatar_initials: string;
      public_username: string | null;
    }
  >(
    `select
       r.id, r.company_id, r.user_id, r.overall_rating, r.written_review,
       r.has_purchased_challenge, r.has_passed_challenge, r.has_received_payout,
       r.status, r.created_at::text, r.updated_at::text,
       c.name as company_name, c.slug as company_slug,
       u.display_name, u.avatar_initials, u.public_username,
       coalesce(hv.helpful_count, 0) as helpful_count_str
     from public.firm_reviews r
     join public.companies c on c.id = r.company_id
     join public.review_user_profiles u on u.id = r.user_id
     left join (
       select review_id, count(*)::int as helpful_count
       from public.review_helpful_votes
       group by review_id
     ) hv on hv.review_id = r.id
     where r.user_id = $1 and r.status = 'active'
     order by r.created_at desc`,
    [userId]
  );

  return Promise.all(
    reviews.map(async (r) => ({
      id: r.id,
      company_id: r.company_id,
      user_id: r.user_id,
      overall_rating: r.overall_rating,
      written_review: r.written_review,
      has_purchased_challenge: r.has_purchased_challenge,
      has_passed_challenge: r.has_passed_challenge,
      has_received_payout: r.has_received_payout,
      status: r.status,
      created_at: r.created_at,
      updated_at: r.updated_at,
      category_ratings: await getCategoryRatingsForReview(r.id),
      images: await getImagesForReview(r.id),
      replies: [],
      helpful_count: Number(r.helpful_count_str),
      user: {
        display_name: r.display_name,
        avatar_initials: r.avatar_initials,
        public_username: r.public_username,
      },
      company_name: r.company_name,
      company_slug: r.company_slug,
    }))
  );
}

/**
 * Get replies posted by a specific user (their own dashboard view).
 */
export async function getRepliesByUser(userId: string): Promise<
  {
    id: string;
    reply_text: string;
    status: string;
    created_at: string;
    review_id: string;
    company_name: string;
    company_slug: string;
    review_snippet: string;
    review_rating: number;
  }[]
> {
  return queryDb(
    `select
       rr.id, rr.reply_text, rr.status, rr.created_at::text,
       r.id as review_id,
       c.name as company_name, c.slug as company_slug,
       left(r.written_review, 160) as review_snippet,
       r.overall_rating as review_rating
     from public.review_replies rr
     join public.firm_reviews r on r.id = rr.review_id
     join public.companies c on c.id = r.company_id
     where rr.user_id = $1 and rr.status = 'active'
     order by rr.created_at desc
     limit 100`,
    [userId]
  );
}

/**
 * Get helpful vote count and user vote status for a review.
 */
export async function getHelpfulVoteStatus(
  reviewId: string,
  userId: string | null
): Promise<{ count: number; userHasVoted: boolean }> {
  const [countRow, voteRow] = await Promise.all([
    queryDb<{ count: string }>(
      `select count(*)::int as count from public.review_helpful_votes where review_id = $1`,
      [reviewId]
    ),
    userId
      ? queryDb<{ id: string }>(
          `select id from public.review_helpful_votes where review_id = $1 and user_id = $2`,
          [reviewId, userId]
        )
      : Promise.resolve([] as { id: string }[]),
  ]);

  return {
    count: Number(countRow[0]?.count ?? 0),
    userHasVoted: voteRow.length > 0,
  };
}

/**
 * Get payout proof reports submitted by a user.
 */
export async function getPayoutProofsByUser(userId: string): Promise<PayoutProofReport[]> {
  const reports = await queryDb<
    PayoutProofReport & {
      company_name: string;
      programme_name: string | null;
      moderator_request_note: string | null;
      trader_response_note: string | null;
      trader_responded_at: string | null;
    }
  >(
    `select
       p.id, p.company_id, p.programme_id, p.user_id, p.account_size::float8,
       p.payout_amount::float8, p.payout_date::text, p.processing_days,
       p.payment_method, p.notes, p.status, p.public_approval,
       p.consent_confirmed, p.submitted_at::text, p.reviewed_at::text,
       p.reviewed_by, p.review_reason,
       p.moderator_request_note, p.trader_response_note,
       p.trader_responded_at::text,
       c.name as company_name, pr.programme_name
     from public.payout_proof_reports p
     join public.companies c on c.id = p.company_id
     left join public.programmes pr on pr.id = p.programme_id
     where p.user_id = $1
     order by p.submitted_at desc`,
    [userId]
  );

  return reports.map((r) => ({
    ...r,
    account_size: Number(r.account_size),
    payout_amount: Number(r.payout_amount),
    user: undefined,
    programme_name: r.programme_name,
  }));
}

/**
 * Get pending payout proof reports for admin moderation.
 */
export async function getPendingPayoutProofs(): Promise<PayoutProofReport[]> {
  return queryDb<PayoutProofReport & { company_name: string; display_name: string }>(
    `select
       p.id, p.company_id, p.programme_id, p.user_id, p.account_size::float8,
       p.payout_amount::float8, p.payout_date::text, p.processing_days,
       p.payment_method, p.notes, p.status, p.public_approval,
       p.consent_confirmed, p.submitted_at::text, p.reviewed_at::text,
       p.reviewed_by, p.review_reason,
       c.name as company_name, u.display_name
     from public.payout_proof_reports p
     join public.companies c on c.id = p.company_id
     join public.review_user_profiles u on u.id = p.user_id
     where p.status = 'pending_review'
     order by p.submitted_at asc`,
    []
  );
}

/**
 * Get all content reports for moderation.
 */
export async function getContentReports(
  status?: string
): Promise<Record<string, unknown>[]> {
  if (status) {
    return queryDb(
      `select cr.id, cr.reporter_user_id, cr.review_id, cr.reply_id, cr.reason,
              cr.details, cr.status, cr.created_at::text,
              u.display_name as reporter_name,
              fr.written_review as review_text,
              rr.reply_text as reply_text,
              c.name as company_name
       from public.content_reports cr
       left join public.review_user_profiles u on u.id = cr.reporter_user_id
       left join public.firm_reviews fr on fr.id = cr.review_id
       left join public.review_replies rr on rr.id = cr.reply_id
       left join public.companies c on c.id = fr.company_id
       where cr.status = $1
       order by cr.created_at desc`,
      [status]
    );
  }
  return queryDb(
    `select cr.id, cr.reporter_user_id, cr.review_id, cr.reply_id, cr.reason,
            cr.details, cr.status, cr.created_at::text,
            u.display_name as reporter_name,
            fr.written_review as review_text,
            rr.reply_text as reply_text,
            c.name as company_name
     from public.content_reports cr
     left join public.review_user_profiles u on u.id = cr.reporter_user_id
     left join public.firm_reviews fr on fr.id = cr.review_id
     left join public.review_replies rr on rr.id = cr.reply_id
     left join public.companies c on c.id = fr.company_id
     order by cr.created_at desc`
  );
}

/**
 * Privacy-safe approved payout reports for a trader's public profile.
 */
export async function getPublicPayoutProofsByUser(
  userId: string
): Promise<(PublicPayoutReport & { company_name: string })[]> {
  return queryDb<PublicPayoutReport & { company_name: string }>(
    `select
       p.id,
       c.name as company_name,
       u.display_name,
       u.avatar_initials,
       p.account_size::float8 as account_size,
       p.payout_amount::float8 as payout_amount,
       p.payout_date::text,
       p.processing_days,
       p.payment_method,
       exists (
         select 1 from public.payout_proof_evidence e where e.payout_report_id = p.id
       ) as has_screenshot,
       true as admin_verified,
       p.submitted_at::text
     from public.payout_proof_reports p
     join public.companies c on c.id = p.company_id
     join public.review_user_profiles u on u.id = p.user_id
     where p.user_id = $1
       and p.public_approval = 'approved'
       and p.status = 'verified'
       and p.consent_confirmed = true
     order by p.payout_date desc, p.submitted_at desc
     limit 20`,
    [userId]
  );
}

/**
 * Admin-only moderation queries. Callers must verify administrator access.
 */
export async function getAdminReviews(status?: string): Promise<{
  id: string;
  company_id: string;
  company_name: string;
  company_slug: string;
  display_name: string;
  overall_rating: number;
  written_review: string;
  status: string;
  created_at: string;
  report_count: string;
}[]> {
  const where = status && status !== "all" ? `where r.status = $1` : "";
  return queryDb(
    `select
       r.id, r.company_id, c.name as company_name, c.slug as company_slug,
       u.display_name, r.overall_rating, r.written_review, r.status,
       r.created_at::text,
       (select count(*)::int from public.content_reports cr where cr.review_id = r.id) as report_count
     from public.firm_reviews r
     join public.companies c on c.id = r.company_id
     join public.review_user_profiles u on u.id = r.user_id
     ${where}
     order by r.created_at desc
     limit 100`,
    where ? [status] : []
  );
}

export async function getAdminPayoutProofs(status?: string): Promise<{
  id: string;
  company_name: string;
  display_name: string;
  account_size: number;
  payout_amount: number;
  payout_date: string;
  processing_days: number | null;
  payment_method: string | null;
  notes: string | null;
  status: string;
  public_approval: string;
  consent_confirmed: boolean;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  review_reason: string | null;
  moderator_request_note: string | null;
  trader_response_note: string | null;
  trader_responded_at: string | null;
}[]> {
  const where = status && status !== "all" ? `where p.status = $1` : "";
  return queryDb(
    `select
       p.id, c.name as company_name, u.display_name,
       p.account_size::float8 as account_size,
       p.payout_amount::float8 as payout_amount,
       p.payout_date::text, p.processing_days, p.payment_method, p.notes,
       p.status, p.public_approval, p.consent_confirmed,
       p.submitted_at::text, p.reviewed_at::text, p.reviewed_by, p.review_reason,
       p.moderator_request_note, p.trader_response_note, p.trader_responded_at::text
     from public.payout_proof_reports p
     join public.companies c on c.id = p.company_id
     join public.review_user_profiles u on u.id = p.user_id
     ${where}
     order by p.submitted_at desc
     limit 100`,
    where ? [status] : []
  );
}

export async function getEvidenceForPayoutReport(payoutReportId: string): Promise<{
  id: string;
  mime_type: string;
  size_bytes: number;
  uploaded_at: string;
}[]> {
  return queryDb(
    `select id, mime_type, size_bytes, uploaded_at::text
     from public.payout_proof_evidence
     where payout_report_id = $1
     order by uploaded_at desc`,
    [payoutReportId]
  );
}

export async function getModerationAuditLogs(limit = 50): Promise<{
  id: string;
  moderator_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  reason: string | null;
  created_at: string;
}[]> {
  return queryDb(
    `select id, moderator_email, action, entity_type, entity_id::text,
            reason, created_at::text
     from public.moderation_audit_logs
     order by created_at desc
     limit $1`,
    [limit]
  );
}

export async function getCompanySlugById(companyId: string): Promise<string | null> {
  const rows = await queryDb<{ slug: string }>(
    `select slug from public.companies where id = $1 limit 1`,
    [companyId]
  );
  return rows[0]?.slug ?? null;
}

export type PublicPayoutReport = {
  id: string;
  display_name: string;
  avatar_initials: string;
  account_size: number;
  payout_amount: number;
  payout_date: string;
  processing_days: number | null;
  payment_method: string | null;
  has_screenshot: boolean;
  admin_verified: boolean;
  submitted_at: string;
};

/**
 * Approved, privacy-safe user-submitted payout reports for a public firm profile.
 * Never returns notes, user IDs, emails, or private evidence references.
 */
export async function getPayoutProofsForCompanyPublic(
  companyId: string
): Promise<PublicPayoutReport[]> {
  return queryDb<PublicPayoutReport>(
    `select
       p.id,
       u.display_name,
       u.avatar_initials,
       p.account_size::float8 as account_size,
       p.payout_amount::float8 as payout_amount,
       p.payout_date::text,
       p.processing_days,
       p.payment_method,
       exists (
         select 1 from public.payout_proof_evidence e where e.payout_report_id = p.id
       ) as has_screenshot,
       (p.status = 'verified' and p.public_approval = 'approved') as admin_verified,
       p.submitted_at::text
     from public.payout_proof_reports p
     join public.review_user_profiles u on u.id = p.user_id
     where p.company_id = $1
       and p.public_approval = 'approved'
       and p.status = 'verified'
       and p.consent_confirmed = true
     order by p.payout_date desc, p.submitted_at desc
     limit 20`,
    [companyId]
  );
}
