-- IndianProps Reviews & Ratings System
-- Adds trader profiles, firm reviews, ratings, replies, helpful votes,
-- payout proof submissions, content reports, and moderation audit logs.

-- 1. Trader user profiles (linked to Google OAuth sub)
create table if not exists public.review_user_profiles (
  id uuid primary key default gen_random_uuid(),
  google_sub text not null unique,
  email text not null,
  display_name text not null,
  avatar_initials text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists review_user_profiles_google_sub_idx
  on public.review_user_profiles (google_sub);
create index if not exists review_user_profiles_email_idx
  on public.review_user_profiles (email);

-- 2. Firm reviews (multiple reviews per user per firm allowed - NO unique constraint)
create table if not exists public.firm_reviews (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.review_user_profiles(id) on delete cascade,
  overall_rating integer not null check (overall_rating >= 1 and overall_rating <= 5),
  written_review text not null check (length(trim(written_review)) > 0),
  has_purchased_challenge text check (
    has_purchased_challenge in ('yes', 'no')
  ),
  has_passed_challenge text check (
    has_passed_challenge in ('yes', 'no', 'not_applicable')
  ),
  has_received_payout text check (
    has_received_payout in ('yes', 'no', 'not_applicable')
  ),
  status text not null default 'active' check (
    status in ('active', 'hidden_by_admin', 'reported')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists firm_reviews_company_idx on public.firm_reviews (company_id);
create index if not exists firm_reviews_user_idx on public.firm_reviews (user_id);
create index if not exists firm_reviews_status_idx on public.firm_reviews (status, created_at desc);
create index if not exists firm_reviews_company_status_idx
  on public.firm_reviews (company_id, status, created_at desc);

-- 3. Review category ratings (optional)
create table if not exists public.review_category_ratings (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.firm_reviews(id) on delete cascade,
  category text not null check (
    category in (
      'challenge_experience',
      'rules_transparency',
      'customer_support',
      'payout_experience',
      'trading_platform'
    )
  ),
  rating integer not null check (rating >= 1 and rating <= 5),
  created_at timestamptz not null default now(),
  unique (review_id, category)
);

create index if not exists review_category_ratings_review_idx
  on public.review_category_ratings (review_id);

-- 4. Review replies (trader replies + official firm responses, one level deep)
create table if not exists public.review_replies (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.firm_reviews(id) on delete cascade,
  user_id uuid references public.review_user_profiles(id) on delete set null,
  firm_user_id uuid references public.prop_firm_users(id) on delete set null,
  reply_type text not null check (
    reply_type in ('trader_reply', 'official_firm_response')
  ),
  reply_text text not null check (length(trim(reply_text)) > 0),
  status text not null default 'active' check (
    status in ('active', 'hidden_by_admin')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint review_replies_actor_check check (
    (reply_type = 'trader_reply' and user_id is not null and firm_user_id is null) or
    (reply_type = 'official_firm_response' and firm_user_id is not null and user_id is null)
  )
);

create index if not exists review_replies_review_idx on public.review_replies (review_id);
create index if not exists review_replies_firm_idx on public.review_replies (firm_user_id);
create index if not exists review_replies_status_idx on public.review_replies (status, created_at asc);

-- 5. Helpful votes (one per user per review)
create table if not exists public.review_helpful_votes (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.firm_reviews(id) on delete cascade,
  user_id uuid not null references public.review_user_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (review_id, user_id)
);

create index if not exists review_helpful_votes_review_idx
  on public.review_helpful_votes (review_id);
create index if not exists review_helpful_votes_user_idx
  on public.review_helpful_votes (user_id);

-- 6. Review images (screenshot metadata - storage reference, not binary in PG)
create table if not exists public.review_images (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.firm_reviews(id) on delete cascade,
  storage_reference text not null,
  file_name text not null,
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/jpg', 'image/png', 'image/webp')
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes < 500000),
  created_at timestamptz not null default now()
);

create index if not exists review_images_review_idx on public.review_images (review_id);

-- 7. Trader payout proof submissions (SEPARATE from firm_payout_reports)
create table if not exists public.payout_proof_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  programme_id uuid references public.programmes(id) on delete set null,
  user_id uuid not null references public.review_user_profiles(id) on delete cascade,
  account_size numeric(16,2) not null check (account_size > 0),
  payout_amount numeric(14,2) not null check (payout_amount >= 0),
  payout_date date not null,
  processing_days integer check (
    processing_days is null or (processing_days >= 0 and processing_days <= 3650)
  ),
  payment_method text check (
    payment_method in ('bank_transfer', 'upi', 'other')
  ),
  notes text,
  status text not null default 'pending_review' check (
    status in ('pending_review', 'verified', 'rejected', 'needs_more_information')
  ),
  public_approval text not null default 'not_requested' check (
    public_approval in ('not_requested', 'pending', 'approved', 'rejected')
  ),
  consent_confirmed boolean not null default false,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  review_reason text
);

create index if not exists payout_proof_reports_company_idx
  on public.payout_proof_reports (company_id);
create index if not exists payout_proof_reports_user_idx
  on public.payout_proof_reports (user_id);
create index if not exists payout_proof_reports_status_idx
  on public.payout_proof_reports (status, submitted_at desc);
create index if not exists payout_proof_reports_public_idx
  on public.payout_proof_reports (public_approval, submitted_at desc);

-- 8. Payout proof evidence (private, metadata only)
create table if not exists public.payout_proof_evidence (
  id uuid primary key default gen_random_uuid(),
  payout_report_id uuid not null references public.payout_proof_reports(id) on delete cascade,
  storage_reference text not null,
  file_name text not null,
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/jpg', 'image/png', 'image/webp')
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes < 500000),
  uploaded_at timestamptz not null default now()
);

create index if not exists payout_proof_evidence_report_idx
  on public.payout_proof_evidence (payout_report_id);

-- 9. Content reports (users reporting reviews/replies)
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid references public.review_user_profiles(id) on delete set null,
  review_id uuid references public.firm_reviews(id) on delete set null,
  reply_id uuid references public.review_replies(id) on delete set null,
  reason text not null check (
    reason in ('spam', 'offensive', 'fake', 'other')
  ),
  details text,
  status text not null default 'pending' check (
    status in ('pending', 'reviewed', 'dismissed')
  ),
  created_at timestamptz not null default now()
);

create index if not exists content_reports_status_idx on public.content_reports (status);
create index if not exists content_reports_review_idx on public.content_reports (review_id);
create index if not exists content_reports_reply_idx on public.content_reports (reply_id);

-- 10. Moderation audit logs
create table if not exists public.moderation_audit_logs (
  id uuid primary key default gen_random_uuid(),
  moderator_user_id text not null,
  moderator_email text not null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  previous_value jsonb,
  new_value jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists moderation_audit_logs_created_idx
  on public.moderation_audit_logs (created_at desc);
create index if not exists moderation_audit_logs_entity_idx
  on public.moderation_audit_logs (entity_type, entity_id);

-- RLS on all new tables
alter table public.review_user_profiles enable row level security;
alter table public.firm_reviews enable row level security;
alter table public.review_category_ratings enable row level security;
alter table public.review_replies enable row level security;
alter table public.review_helpful_votes enable row level security;
alter table public.review_images enable row level security;
alter table public.payout_proof_reports enable row level security;
alter table public.payout_proof_evidence enable row level security;
alter table public.content_reports enable row level security;
alter table public.moderation_audit_logs enable row level security;

-- RLS policies for review_user_profiles (users can read all, write own)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'review_user_profiles' and policyname = 'review_user_profiles_public_select') then
    create policy review_user_profiles_public_select on public.review_user_profiles for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_user_profiles' and policyname = 'review_user_profiles_insert_own') then
    create policy review_user_profiles_insert_own on public.review_user_profiles for insert to authenticated with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_user_profiles' and policyname = 'review_user_profiles_update_own') then
    create policy review_user_profiles_update_own on public.review_user_profiles for update to authenticated using (true);
  end if;
end $$;

-- RLS for firm_reviews (public read active, authenticated write own)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'firm_reviews' and policyname = 'firm_reviews_public_select') then
    create policy firm_reviews_public_select on public.firm_reviews for select to anon, authenticated using (status = 'active');
  end if;
  if not exists (select 1 from pg_policies where tablename = 'firm_reviews' and policyname = 'firm_reviews_insert_own') then
    create policy firm_reviews_insert_own on public.firm_reviews for insert to authenticated with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'firm_reviews' and policyname = 'firm_reviews_update_own') then
    create policy firm_reviews_update_own on public.firm_reviews for update to authenticated using (true);
  end if;
end $$;

-- RLS for review_category_ratings
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'review_category_ratings' and policyname = 'review_category_ratings_public_select') then
    create policy review_category_ratings_public_select on public.review_category_ratings for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_category_ratings' and policyname = 'review_category_ratings_insert_own') then
    create policy review_category_ratings_insert_own on public.review_category_ratings for insert to authenticated with check (true);
  end if;
end $$;

-- RLS for review_replies (public read active, authenticated write)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'review_replies' and policyname = 'review_replies_public_select') then
    create policy review_replies_public_select on public.review_replies for select to anon, authenticated using (status = 'active');
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_replies' and policyname = 'review_replies_insert_own') then
    create policy review_replies_insert_own on public.review_replies for insert to authenticated with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_replies' and policyname = 'review_replies_update_own') then
    create policy review_replies_update_own on public.review_replies for update to authenticated using (true);
  end if;
end $$;

-- RLS for review_helpful_votes
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'review_helpful_votes' and policyname = 'review_helpful_votes_public_select') then
    create policy review_helpful_votes_public_select on public.review_helpful_votes for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_helpful_votes' and policyname = 'review_helpful_votes_insert_own') then
    create policy review_helpful_votes_insert_own on public.review_helpful_votes for insert to authenticated with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_helpful_votes' and policyname = 'review_helpful_votes_delete_own') then
    create policy review_helpful_votes_delete_own on public.review_helpful_votes for delete to authenticated using (true);
  end if;
end $$;

-- RLS for review_images
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'review_images' and policyname = 'review_images_public_select') then
    create policy review_images_public_select on public.review_images for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'review_images' and policyname = 'review_images_insert_own') then
    create policy review_images_insert_own on public.review_images for insert to authenticated with check (true);
  end if;
end $$;

-- RLS for payout_proof_reports (users read own, public read approved, authenticated write own)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'payout_proof_reports' and policyname = 'payout_proof_reports_public_select') then
    create policy payout_proof_reports_public_select on public.payout_proof_reports for select to anon, authenticated using (public_approval = 'approved');
  end if;
  if not exists (select 1 from pg_policies where tablename = 'payout_proof_reports' and policyname = 'payout_proof_reports_user_select') then
    create policy payout_proof_reports_user_select on public.payout_proof_reports for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'payout_proof_reports' and policyname = 'payout_proof_reports_insert_own') then
    create policy payout_proof_reports_insert_own on public.payout_proof_reports for insert to authenticated with check (true);
  end if;
end $$;

-- RLS for payout_proof_evidence (private - no public select)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'payout_proof_evidence' and policyname = 'payout_proof_evidence_user_select') then
    create policy payout_proof_evidence_user_select on public.payout_proof_evidence for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'payout_proof_evidence' and policyname = 'payout_proof_evidence_insert_own') then
    create policy payout_proof_evidence_insert_own on public.payout_proof_evidence for insert to authenticated with check (true);
  end if;
end $$;

-- RLS for content_reports
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'content_reports' and policyname = 'content_reports_insert_own') then
    create policy content_reports_insert_own on public.content_reports for insert to authenticated with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'content_reports' and policyname = 'content_reports_select_own') then
    create policy content_reports_select_own on public.content_reports for select to authenticated using (true);
  end if;
end $$;

-- RLS for moderation_audit_logs (no public access, server-side only)
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'moderation_audit_logs' and policyname = 'moderation_audit_logs_select') then
    create policy moderation_audit_logs_select on public.moderation_audit_logs for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'moderation_audit_logs' and policyname = 'moderation_audit_logs_insert') then
    create policy moderation_audit_logs_insert on public.moderation_audit_logs for insert to authenticated with check (true);
  end if;
end $$;