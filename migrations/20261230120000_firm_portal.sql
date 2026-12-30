-- IndianProps Prop Firm Portal: private accounts, approval workflow,
-- firm-reported statistics, privacy-safe payout reports, and audit logging.

-- Extend metric names and attribution for firm-submitted statistics.
do $$
begin
  if exists (select 1 from pg_constraint where conname = 'company_metrics_metric_name_check') then
    alter table public.company_metrics drop constraint company_metrics_metric_name_check;
  end if;
  if exists (select 1 from pg_constraint where conname = 'company_metrics_attribution_check') then
    alter table public.company_metrics drop constraint company_metrics_attribution_check;
  end if;
end $$;

alter table public.company_metrics
  add constraint company_metrics_metric_name_check check (
    metric_name in (
      'founded_year',
      'participants',
      'registered_users',
      'active_traders',
      'accounts_created',
      'challenges_purchased',
      'accounts_passed',
      'funded_accounts',
      'total_payouts',
      'total_payout_amount',
      'highest_payout',
      'average_payout',
      'latest_payout_date',
      'research_capital_allocated',
      'campus_partnerships',
      'other'
    )
  );

alter table public.company_metrics
  add constraint company_metrics_attribution_check check (
    attribution in (
      'Company reported',
      'Firm-reported',
      'Independently verified',
      'Public record',
      'User reported'
    )
  );

-- 16. Extended firm profile fields (1:1 with companies, no duplication of core fields)
create table if not exists public.firm_profile_details (
  company_id uuid primary key references public.companies(id) on delete cascade,
  short_description text,
  operating_countries text,
  payment_methods text,
  supported_platforms text,
  support_availability text,
  minimum_age integer check (minimum_age is null or (minimum_age >= 12 and minimum_age <= 100)),
  restricted_countries text,
  terms_url text,
  refund_policy text,
  general_faq text,
  contact_email text,
  contact_phone text,
  social_links jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 17. Prop firm login accounts (exactly one per company, bcrypt hash only)
create table if not exists public.prop_firm_users (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null unique references public.companies(id) on delete cascade,
  username text not null unique,
  password_hash text not null,
  active boolean not null default true,
  must_change_password boolean not null default true,
  failed_login_count integer not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  password_changed_at timestamptz,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prop_firm_users_username_format check (
    username ~ '^[a-z0-9][a-z0-9_-]{2,49}$'
  ),
  constraint prop_firm_users_hash_format check (password_hash ~ '^\$2[aby]\$')
);

-- 18. Server-side sessions (only SHA-256 token hashes are stored)
create table if not exists public.prop_firm_sessions (
  id uuid primary key default gen_random_uuid(),
  firm_user_id uuid not null references public.prop_firm_users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  token_hash text not null unique,
  must_change_password boolean not null default true,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists prop_firm_sessions_company_idx on public.prop_firm_sessions (company_id);
create index if not exists prop_firm_sessions_expires_idx on public.prop_firm_sessions (expires_at);

-- 19. Login attempt tracking for rate limiting and brute-force protection
create table if not exists public.prop_firm_login_attempts (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  ip_hash text not null,
  succeeded boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists prop_firm_login_attempts_username_idx
  on public.prop_firm_login_attempts (username, created_at desc);
create index if not exists prop_firm_login_attempts_ip_idx
  on public.prop_firm_login_attempts (ip_hash, created_at desc);

-- 20. Firm-submitted change requests (approval workflow)
create table if not exists public.firm_change_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  submitted_by uuid references public.prop_firm_users(id) on delete set null,
  entity_type text not null check (
    entity_type in (
      'company',
      'programme',
      'account_offer',
      'challenge_phase',
      'programme_rules',
      'company_metric',
      'company_contact',
      'payout_report'
    )
  ),
  entity_id uuid,
  action text not null check (action in ('create', 'update', 'delete')),
  payload jsonb not null,
  previous_value jsonb,
  status text not null default 'Pending' check (
    status in ('Pending', 'Approved', 'Rejected')
  ),
  submitted_note text,
  reviewed_by text,
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists firm_change_requests_company_status_idx
  on public.firm_change_requests (company_id, status, created_at desc);
create index if not exists firm_change_requests_status_idx
  on public.firm_change_requests (status, created_at desc);

-- 21. Firm-submitted payout reports (privacy-safe by default)
create table if not exists public.firm_payout_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  trader_display_name text not null,
  account_size numeric(16,2) check (account_size is null or account_size > 0),
  programme_id uuid references public.programmes(id) on delete set null,
  programme_label text,
  payout_amount numeric(14,2) not null check (payout_amount >= 0),
  payout_date date not null,
  processing_days integer check (
    processing_days is null or (processing_days >= 0 and processing_days <= 3650)
  ),
  payment_method text,
  status text not null default 'Processed' check (
    status in ('Processed', 'Pending', 'Rejected')
  ),
  reference_id text,
  notes text,
  public_approval text not null default 'Not requested' check (
    public_approval in ('Not requested', 'Pending', 'Approved', 'Rejected')
  ),
  consent_confirmed boolean not null default false,
  submitted_by uuid references public.prop_firm_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists firm_payout_reports_company_date_idx
  on public.firm_payout_reports (company_id, payout_date desc);
create index if not exists firm_payout_reports_public_idx
  on public.firm_payout_reports (public_approval, payout_date desc);

-- 22. Private payout evidence (bytes stored in PostgreSQL, never public)
create table if not exists public.payout_evidence_files (
  id uuid primary key default gen_random_uuid(),
  payout_report_id uuid not null references public.firm_payout_reports(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  file_name text not null,
  mime_type text not null check (
    mime_type in ('image/png', 'image/jpeg', 'application/pdf')
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  content bytea not null,
  uploaded_by uuid references public.prop_firm_users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists payout_evidence_files_report_idx
  on public.payout_evidence_files (payout_report_id);
create index if not exists payout_evidence_files_company_idx
  on public.payout_evidence_files (company_id);

-- 23. Unified audit log for portal changes and reviews
create table if not exists public.firm_audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_type text not null check (
    actor_type in ('firm_admin', 'super_admin', 'system')
  ),
  actor_label text not null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  previous_value jsonb,
  new_value jsonb,
  status text not null default 'Recorded',
  reviewer text,
  created_at timestamptz not null default now()
);

create index if not exists firm_audit_logs_company_created_idx
  on public.firm_audit_logs (company_id, created_at desc);
create index if not exists firm_audit_logs_entity_idx
  on public.firm_audit_logs (entity_type, entity_id);

-- RLS enabled on every new table. No anon/authenticated policies or grants:
-- all portal data is accessed only by the server-side database pool.
alter table public.firm_profile_details enable row level security;
alter table public.prop_firm_users enable row level security;
alter table public.prop_firm_sessions enable row level security;
alter table public.prop_firm_login_attempts enable row level security;
alter table public.firm_change_requests enable row level security;
alter table public.firm_payout_reports enable row level security;
alter table public.payout_evidence_files enable row level security;
alter table public.firm_audit_logs enable row level security;
