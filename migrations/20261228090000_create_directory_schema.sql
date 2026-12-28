-- IndianProps Trading Firm Directory Schema
-- Tables in public schema with RLS, grants, indexes, and constraints.

-- 1. Companies
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  brand_name text not null,
  legal_entity_name text,
  company_description text,
  official_website text,
  logo_url text,
  country text not null default 'India',
  state text,
  city text,
  registered_address text,
  cin text,
  gstin text,
  founded_year integer check (founded_year is null or (founded_year >= 1900 and founded_year <= 2100)),
  incorporation_date date,
  operating_since date,
  business_model text not null check (
    business_model in (
      'Traditional proprietary trading',
      'Simulated trading evaluation',
      'Simulated evaluation with performance rewards',
      'Research-based evaluation lab',
      'Funded trader programme',
      'Other'
    )
  ),
  trading_environment text not null default 'Unknown' check (
    trading_environment in ('Live', 'Simulated', 'Hybrid', 'Unknown')
  ),
  regulatory_status text,
  company_status text not null default 'Active' check (
    company_status in ('Active', 'Inactive', 'Suspended', 'Unknown')
  ),
  verification_status text not null default 'Unverified' check (
    verification_status in (
      'Unverified',
      'Information sourced',
      'Partially verified',
      'Verified',
      'Under review'
    )
  ),
  featured boolean not null default false,
  has_conflict boolean not null default false,
  conflict_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_verified_at timestamptz
);

create index companies_business_model_idx on public.companies (business_model);
create index companies_verification_status_idx on public.companies (verification_status);
create index companies_featured_idx on public.companies (featured) where featured = true;

-- 2. Programmes
create table public.programmes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  programme_name text not null,
  programme_slug text not null,
  programme_type text not null check (
    programme_type in (
      'Instant',
      '1-Step',
      '2-Step',
      '3-Step',
      'Classic',
      'FastTrack',
      'ProTrack',
      'Multiplier',
      'Research Programme',
      'Other'
    )
  ),
  description text,
  evaluation_type text,
  account_currency text not null default 'INR',
  profit_share_min numeric(5,2) check (profit_share_min is null or (profit_share_min >= 0 and profit_share_min <= 100)),
  profit_share_max numeric(5,2) check (profit_share_max is null or (profit_share_max >= 0 and profit_share_max <= 100)),
  payout_frequency text,
  payout_method text,
  refundable_fee boolean,
  active boolean not null default true,
  source_url text,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint programmes_company_slug_uniq unique (company_id, programme_slug)
);

create index programmes_company_id_idx on public.programmes (company_id);
create index programmes_type_idx on public.programmes (programme_type);

-- 3. Company Sources
create table public.company_sources (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  programme_id uuid references public.programmes(id) on delete set null,
  source_type text not null check (
    source_type in (
      'Official website',
      'Official pricing page',
      'Official programme rules',
      'Official terms',
      'Official payout page',
      'Government record',
      'Other'
    )
  ),
  source_url text not null,
  source_title text,
  extracted_at timestamptz not null default now(),
  published_at timestamptz,
  content_summary text,
  verification_status text not null default 'Information sourced' check (
    verification_status in (
      'Unverified',
      'Information sourced',
      'Partially verified',
      'Verified',
      'Under review'
    )
  ),
  source_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint company_sources_uniq unique (company_id, source_type, source_url)
);

create index company_sources_company_idx on public.company_sources (company_id);
create index company_sources_programme_idx on public.company_sources (programme_id);

-- 4. Company Contacts
create table public.company_contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  contact_type text not null check (
    contact_type in (
      'email',
      'phone',
      'support_url',
      'discord',
      'telegram',
      'twitter',
      'instagram',
      'linkedin',
      'youtube',
      'address',
      'other'
    )
  ),
  contact_value text not null,
  label text,
  source_url text,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint company_contacts_uniq unique (company_id, contact_type, contact_value)
);

create index company_contacts_company_idx on public.company_contacts (company_id);

-- 5. Company Metrics
create table public.company_metrics (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  metric_name text not null check (
    metric_name in (
      'founded_year',
      'participants',
      'registered_users',
      'active_traders',
      'accounts_created',
      'total_payouts',
      'total_payout_amount',
      'research_capital_allocated',
      'campus_partnerships',
      'other'
    )
  ),
  metric_value text not null,
  metric_unit text,
  attribution text not null check (
    attribution in (
      'Company reported',
      'Independently verified',
      'Public record',
      'User reported'
    )
  ),
  verification_status text not null default 'Unverified' check (
    verification_status in (
      'Unverified',
      'Information sourced',
      'Partially verified',
      'Verified',
      'Under review'
    )
  ),
  source_url text,
  reported_date date,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint company_metrics_uniq unique (company_id, metric_name, attribution)
);

create index company_metrics_company_idx on public.company_metrics (company_id);

-- 6. Company Verifications
create table public.company_verifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  verification_type text not null,
  status text not null check (
    status in (
      'Unverified',
      'Information sourced',
      'Partially verified',
      'Verified',
      'Under review',
      'Conflict flagged'
    )
  ),
  summary text not null,
  discrepancy_details text,
  evidence_url text,
  checked_by text,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint company_verifications_uniq unique (company_id, verification_type)
);

create index company_verifications_company_idx on public.company_verifications (company_id);

-- 7. Challenge Phases
create table public.challenge_phases (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id) on delete cascade,
  phase_number integer not null check (phase_number >= 0),
  phase_name text not null,
  profit_target numeric(12,2),
  profit_target_type text check (
    profit_target_type is null or profit_target_type in ('percent', 'points', 'amount', 'none', 'other')
  ),
  max_daily_drawdown numeric(12,2),
  max_total_drawdown numeric(12,2),
  drawdown_type text,
  min_trading_days integer,
  max_trading_days integer,
  time_limit_days integer,
  consistency_rule text,
  notes text,
  constraint challenge_phases_prog_num_uniq unique (programme_id, phase_number)
);

create index challenge_phases_programme_idx on public.challenge_phases (programme_id);

-- 8. Account Offers
create table public.account_offers (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id) on delete cascade,
  account_size numeric(16,2) not null check (account_size > 0),
  account_currency text not null default 'INR',
  fee_amount numeric(12,2),
  fee_currency text not null default 'INR',
  fee_includes_gst boolean,
  original_fee numeric(12,2),
  discounted_fee numeric(12,2),
  active boolean not null default true,
  source_url text,
  valid_from date,
  valid_until date,
  last_verified_at timestamptz,
  constraint account_offers_uniq unique (programme_id, account_size, account_currency)
);

create index account_offers_programme_idx on public.account_offers (programme_id);
create index account_offers_size_idx on public.account_offers (account_size);
create index account_offers_fee_idx on public.account_offers (fee_amount);

-- 9. Programme Rules
create table public.programme_rules (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null unique references public.programmes(id) on delete cascade,
  daily_drawdown_percent numeric(6,2),
  maximum_drawdown_percent numeric(6,2),
  drawdown_method text,
  profit_target_percent numeric(6,2),
  minimum_trading_days integer,
  maximum_trading_days integer,
  news_trading_allowed boolean,
  overnight_trading_allowed boolean,
  weekend_trading_allowed boolean,
  algo_trading_allowed boolean,
  copy_trading_allowed boolean,
  ea_trading_allowed boolean,
  hedging_allowed boolean,
  stop_loss_required boolean,
  maximum_open_positions integer,
  payout_cycle_days integer,
  payout_processing_days integer,
  minimum_payout numeric(12,2),
  payout_currency text,
  profit_split text,
  refund_policy text,
  additional_rules text,
  source_url text,
  last_verified_at timestamptz
);

-- 10. Instruments
create table public.instruments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category text not null
);

-- 11. Programme Instruments
create table public.programme_instruments (
  programme_id uuid not null references public.programmes(id) on delete cascade,
  instrument_id uuid not null references public.instruments(id) on delete cascade,
  primary key (programme_id, instrument_id)
);

create index programme_instruments_instrument_idx on public.programme_instruments (instrument_id);

-- 12. Coupons
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  programme_id uuid references public.programmes(id) on delete set null,
  coupon_code text not null,
  discount_type text not null check (discount_type in ('percent', 'flat', 'other')),
  discount_value numeric(12,2),
  description text,
  valid_from date,
  expiry_date date,
  terms text,
  official_source_url text,
  affiliate_url text,
  status text not null default 'Unverified' check (
    status in ('Active', 'Expired', 'Unverified', 'Disabled')
  ),
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_company_code_uniq unique (company_id, coupon_code)
);

create index coupons_company_idx on public.coupons (company_id);
create index coupons_status_idx on public.coupons (status);

-- 13. Data History
create table public.data_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (
    entity_type in (
      'programme_fee',
      'account_size',
      'profit_target',
      'drawdown_rule',
      'profit_split',
      'coupon',
      'payout_schedule',
      'company',
      'other'
    )
  ),
  entity_id uuid not null,
  company_id uuid references public.companies(id) on delete set null,
  field_name text not null,
  previous_value jsonb,
  new_value jsonb,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  changed_by text,
  change_reason text,
  source_url text,
  created_at timestamptz not null default now()
);

create index data_history_entity_idx on public.data_history (entity_type, entity_id);
create index data_history_company_idx on public.data_history (company_id);

-- 14. Data Import Logs
create table public.data_import_logs (
  id uuid primary key default gen_random_uuid(),
  import_name text not null,
  status text not null check (status in ('started', 'succeeded', 'failed', 'partial')),
  companies_processed integer not null default 0,
  programmes_processed integer not null default 0,
  offers_processed integer not null default 0,
  coupons_processed integer not null default 0,
  metrics_processed integer not null default 0,
  notes text,
  report jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 15. Admin Users (server-side RBAC)
create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  user_id text unique,
  role text not null default 'admin',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on all tables
alter table public.companies enable row level security;
alter table public.programmes enable row level security;
alter table public.company_sources enable row level security;
alter table public.company_contacts enable row level security;
alter table public.company_metrics enable row level security;
alter table public.company_verifications enable row level security;
alter table public.challenge_phases enable row level security;
alter table public.account_offers enable row level security;
alter table public.programme_rules enable row level security;
alter table public.instruments enable row level security;
alter table public.programme_instruments enable row level security;
alter table public.coupons enable row level security;
alter table public.data_history enable row level security;
alter table public.data_import_logs enable row level security;
alter table public.admin_users enable row level security;

-- Public read-only policies for directory tables
create policy "companies_public_select" on public.companies for select to anon, authenticated using (true);
create policy "programmes_public_select" on public.programmes for select to anon, authenticated using (active = true);
create policy "company_sources_public_select" on public.company_sources for select to anon, authenticated using (true);
create policy "company_contacts_public_select" on public.company_contacts for select to anon, authenticated using (true);
create policy "company_metrics_public_select" on public.company_metrics for select to anon, authenticated using (true);
create policy "company_verifications_public_select" on public.company_verifications for select to anon, authenticated using (true);
create policy "challenge_phases_public_select" on public.challenge_phases for select to anon, authenticated using (true);
create policy "account_offers_public_select" on public.account_offers for select to anon, authenticated using (active = true);
create policy "programme_rules_public_select" on public.programme_rules for select to anon, authenticated using (true);
create policy "instruments_public_select" on public.instruments for select to anon, authenticated using (true);
create policy "programme_instruments_public_select" on public.programme_instruments for select to anon, authenticated using (true);
create policy "coupons_public_select" on public.coupons for select to anon, authenticated using (
  status = 'Active' and (expiry_date is null or expiry_date >= current_date)
);

-- Grants for public directory tables (read-only)
grant select on public.companies to anon, authenticated;
grant select on public.programmes to anon, authenticated;
grant select on public.company_sources to anon, authenticated;
grant select on public.company_contacts to anon, authenticated;
grant select on public.company_metrics to anon, authenticated;
grant select on public.company_verifications to anon, authenticated;
grant select on public.challenge_phases to anon, authenticated;
grant select on public.account_offers to anon, authenticated;
grant select on public.programme_rules to anon, authenticated;
grant select on public.instruments to anon, authenticated;
grant select on public.programme_instruments to anon, authenticated;
grant select on public.coupons to anon, authenticated;

-- No anon/authenticated grants on data_history, data_import_logs, or admin_users (server-side amplify_admin only).
