-- IndianProps Trader Dashboard completion
-- 1. Real user-initiated review deletion (distinct from admin hiding)
-- 2. Stable public usernames for trader profiles
-- 3. Trader replies to moderator requests on payout proofs

-- 1. Allow reviews to be soft-deleted by their author, distinct from moderation.
update public.firm_reviews
   set status = 'deleted_by_user'
 where id in (
   select r.id from public.firm_reviews r
   left join public.content_reports cr on cr.review_id = r.id
   where r.status = 'hidden_by_admin'
     and not exists (
       select 1 from public.moderation_audit_logs mal
       where mal.entity_type = 'firm_review' and mal.entity_id = r.id
         and mal.action in ('hide_review', 'restore_review')
     )
 );

alter table public.firm_reviews
  drop constraint if exists firm_reviews_status_check;

alter table public.firm_reviews
  add constraint firm_reviews_status_check check (
    status in ('active', 'hidden_by_admin', 'reported', 'deleted_by_user')
  );

-- 2. Stable public username per trader profile (unique, URL-safe).
alter table public.review_user_profiles
  add column if not exists public_username text;

create unique index if not exists review_user_profiles_public_username_idx
  on public.review_user_profiles (public_username)
  where public_username is not null;

-- Backfill public_username from display_name for existing profiles.
update public.review_user_profiles
   set public_username = regexp_replace(lower(trim(display_name)), '[^a-z0-9]+', '-', 'g')
 where public_username is null
   and id not in (
     select id from (
       select id,
              regexp_replace(lower(trim(display_name)), '[^a-z0-9]+', '-', 'g') as candidate,
              row_number() over (
                partition by regexp_replace(lower(trim(display_name)), '[^a-z0-9]+', '-', 'g')
                order by created_at asc
              ) as rn
       from public.review_user_profiles
     ) ranked
     where ranked.rn > 1
   );

-- Generate unique public_username on insert when not provided.
create or replace function public.generate_public_username()
returns trigger as $$
declare
  base text;
  candidate text;
  suffix integer := 0;
begin
  if new.public_username is null or length(trim(new.public_username)) = 0 then
    base := regexp_replace(lower(trim(coalesce(new.display_name, 'trader'))), '[^a-z0-9]+', '-', 'g');
    base := trim(both '-' from base);
    if base = '' or base is null then
      base := 'trader';
    end if;
    candidate := base;
    while exists (select 1 from public.review_user_profiles where public_username = candidate) loop
      suffix := suffix + 1;
      candidate := base || '-' || suffix;
    end loop;
    new.public_username := candidate;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_public_username on public.review_user_profiles;
create trigger set_public_username
  before insert on public.review_user_profiles
  for each row execute function public.generate_public_username();

-- Keep public_username in sync when display_name changes and username untouched.
create or replace function public.sync_public_username_on_update()
returns trigger as $$
declare
  base text;
  candidate text;
  suffix integer := 0;
begin
  if new.display_name is distinct from old.display_name
     and new.public_username is not distinct from old.public_username then
    base := regexp_replace(lower(trim(coalesce(new.display_name, 'trader'))), '[^a-z0-9]+', '-', 'g');
    base := trim(both '-' from base);
    if base = '' or base is null then
      base := 'trader';
    end if;
    candidate := base;
    while exists (select 1 from public.review_user_profiles where public_username = candidate) loop
      suffix := suffix + 1;
      candidate := base || '-' || suffix;
    end loop;
    new.public_username := candidate;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists sync_public_username on public.review_user_profiles;
create trigger sync_public_username
  before update on public.review_user_profiles
  for each row execute function public.sync_public_username_on_update();

-- 3. Trader replies to moderator requests on their own payout proofs.
alter table public.payout_proof_reports
  add column if not exists moderator_request_note text,
  add column if not exists trader_response_note text,
  add column if not exists trader_responded_at timestamptz;

-- 4. Lookup support for trader public profiles.
create index if not exists review_user_profiles_public_username_trgm
  on public.review_user_profiles (public_username);
