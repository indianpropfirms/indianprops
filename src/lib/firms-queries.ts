import "server-only";
import { queryDb } from "@/lib/db";

export type FirmDirectoryFilters = {
  q?: string;
  businessModel?: string;
  programmeType?: string;
  instrument?: string;
  accountSize?: string;
  feeRange?: string;
  minProfitShare?: string;
  couponOnly?: boolean;
  verificationStatus?: string;
};

export type FirmDirectoryItem = {
  id: string;
  slug: string;
  name: string;
  brand_name: string;
  logo_url: string | null;
  company_description: string | null;
  official_website: string | null;
  city: string | null;
  state: string | null;
  business_model: string;
  trading_environment: string;
  verification_status: string;
  has_conflict: boolean;
  featured: boolean;
  last_verified_at: string | null;
  updated_at: string;
  programme_types: string[];
  instruments: string[];
  account_sizes: number[];
  min_fee: number | null;
  min_account_size: number | null;
  max_account_size: number | null;
  profit_share_min: number | null;
  profit_share_max: number | null;
  active_coupon_code: string | null;
  active_coupon_discount: string | null;
};

export async function getFirmsDirectory(
  filters: FirmDirectoryFilters = {}
): Promise<FirmDirectoryItem[]> {
  const conditions: string[] = ["c.company_status = 'Active'"];
  const params: unknown[] = [];

  const addParam = (val: unknown) => {
    params.push(val);
    return `$${params.length}`;
  };

  if (filters.q?.trim()) {
    const p = addParam(`%${filters.q.trim()}%`);
    conditions.push(
      `(c.name ilike ${p} or c.brand_name ilike ${p} or coalesce(c.legal_entity_name, '') ilike ${p})`
    );
  }

  if (filters.businessModel) {
    const p = addParam(filters.businessModel);
    conditions.push(`c.business_model = ${p}`);
  }

  if (filters.verificationStatus) {
    const p = addParam(filters.verificationStatus);
    conditions.push(`c.verification_status = ${p}`);
  }

  if (filters.programmeType) {
    const p = addParam(filters.programmeType);
    conditions.push(
      `exists (select 1 from public.programmes p2 where p2.company_id = c.id and p2.active = true and p2.programme_type = ${p})`
    );
  }

  if (filters.instrument) {
    const p = addParam(filters.instrument);
    conditions.push(
      `exists (
        select 1 from public.programmes p2
        join public.programme_instruments pi2 on pi2.programme_id = p2.id
        join public.instruments i2 on i2.id = pi2.instrument_id
        where p2.company_id = c.id and p2.active = true and i2.code = ${p}
      )`
    );
  }

  if (filters.accountSize) {
    const sizeNum = Number(filters.accountSize);
    if (Number.isFinite(sizeNum) && sizeNum > 0) {
      const p = addParam(sizeNum);
      conditions.push(
        `exists (
          select 1 from public.programmes p2
          join public.account_offers ao2 on ao2.programme_id = p2.id
          where p2.company_id = c.id and p2.active = true and ao2.active = true and ao2.account_size = ${p}
        )`
      );
    }
  }

  if (filters.feeRange) {
    let feeCond = "";
    if (filters.feeRange === "under-3000") {
      feeCond = "ao2.fee_amount < 3000";
    } else if (filters.feeRange === "3000-10000") {
      feeCond = "ao2.fee_amount >= 3000 and ao2.fee_amount <= 10000";
    } else if (filters.feeRange === "10000-25000") {
      feeCond = "ao2.fee_amount > 10000 and ao2.fee_amount <= 25000";
    } else if (filters.feeRange === "25000-plus") {
      feeCond = "ao2.fee_amount > 25000";
    }
    if (feeCond) {
      conditions.push(
        `exists (
          select 1 from public.programmes p2
          join public.account_offers ao2 on ao2.programme_id = p2.id
          where p2.company_id = c.id and p2.active = true and ao2.active = true and ao2.fee_amount is not null and ${feeCond}
        )`
      );
    }
  }

  if (filters.minProfitShare) {
    const ps = Number(filters.minProfitShare);
    if (Number.isFinite(ps) && ps > 0) {
      const p = addParam(ps);
      conditions.push(
        `exists (
          select 1 from public.programmes p2
          where p2.company_id = c.id and p2.active = true and coalesce(p2.profit_share_max, p2.profit_share_min, 0) >= ${p}
        )`
      );
    }
  }

  if (filters.couponOnly) {
    conditions.push(
      `exists (
        select 1 from public.coupons cp2
        where cp2.company_id = c.id
          and cp2.status = 'Active'
          and (cp2.expiry_date is null or cp2.expiry_date >= current_date)
      )`
    );
  }

  const sql = `
    select
      c.id,
      c.slug,
      c.name,
      c.brand_name,
      c.logo_url,
      c.company_description,
      c.official_website,
      c.city,
      c.state,
      c.business_model,
      c.trading_environment,
      c.verification_status,
      c.has_conflict,
      c.featured,
      c.last_verified_at::text,
      c.updated_at::text,
      coalesce(
        (select array_agg(distinct p.programme_type order by p.programme_type)
         from public.programmes p where p.company_id = c.id and p.active = true),
        array[]::text[]
      ) as programme_types,
      coalesce(
        (select array_agg(distinct i.code order by i.code)
         from public.programmes p
         join public.programme_instruments pi on pi.programme_id = p.id
         join public.instruments i on i.id = pi.instrument_id
         where p.company_id = c.id and p.active = true),
        array[]::text[]
      ) as instruments,
      coalesce(
        (select array_agg(distinct ao.account_size::float8 order by ao.account_size::float8)
         from public.programmes p
         join public.account_offers ao on ao.programme_id = p.id
         where p.company_id = c.id and p.active = true and ao.active = true),
        array[]::float8[]
      ) as account_sizes,
      (select min(ao.fee_amount)::float8
       from public.programmes p
       join public.account_offers ao on ao.programme_id = p.id
       where p.company_id = c.id and p.active = true and ao.active = true and ao.fee_amount is not null) as min_fee,
      (select min(ao.account_size)::float8
       from public.programmes p
       join public.account_offers ao on ao.programme_id = p.id
       where p.company_id = c.id and p.active = true and ao.active = true) as min_account_size,
      (select max(ao.account_size)::float8
       from public.programmes p
       join public.account_offers ao on ao.programme_id = p.id
       where p.company_id = c.id and p.active = true and ao.active = true) as max_account_size,
      (select min(p.profit_share_min)::float8
       from public.programmes p where p.company_id = c.id and p.active = true) as profit_share_min,
      (select max(p.profit_share_max)::float8
       from public.programmes p where p.company_id = c.id and p.active = true) as profit_share_max,
      (select cp.coupon_code
       from public.coupons cp
       where cp.company_id = c.id and cp.status = 'Active'
         and (cp.expiry_date is null or cp.expiry_date >= current_date)
       order by cp.created_at desc limit 1) as active_coupon_code,
      (select case
         when cp.discount_type = 'percent' and cp.discount_value is not null then cp.discount_value::int || '% OFF'
         when cp.discount_type = 'flat' and cp.discount_value is not null then '₹' || cp.discount_value::int || ' OFF'
         else cp.description
       end
       from public.coupons cp
       where cp.company_id = c.id and cp.status = 'Active'
         and (cp.expiry_date is null or cp.expiry_date >= current_date)
       order by cp.created_at desc limit 1) as active_coupon_discount
    from public.companies c
    where ${conditions.join(" and ")}
    order by c.featured desc, c.name asc
  `;

  return queryDb<FirmDirectoryItem>(sql, params);
}

export async function getAvailableFilterOptions() {
  const [instruments, accountSizes] = await Promise.all([
    queryDb<{ code: string; name: string }>(
      `select distinct i.code, i.name
       from public.instruments i
       join public.programme_instruments pi on pi.instrument_id = i.id
       order by i.name asc`
    ),
    queryDb<{ account_size: number }>(
      `select distinct account_size::float8 as account_size
       from public.account_offers
       where active = true
       order by account_size asc`
    ),
  ]);
  return { instruments, accountSizes: accountSizes.map((r) => r.account_size) };
}

export async function getFirmBySlug(slug: string) {
  const companies = await queryDb<{
    id: string;
    name: string;
    slug: string;
    brand_name: string;
    legal_entity_name: string | null;
    company_description: string | null;
    official_website: string | null;
    logo_url: string | null;
    country: string;
    state: string | null;
    city: string | null;
    registered_address: string | null;
    cin: string | null;
    gstin: string | null;
    founded_year: number | null;
    incorporation_date: string | null;
    operating_since: string | null;
    business_model: string;
    trading_environment: string;
    regulatory_status: string | null;
    company_status: string;
    verification_status: string;
    has_conflict: boolean;
    conflict_notes: string | null;
    last_verified_at: string | null;
    updated_at: string;
  }>(
    `select
      id, name, slug, brand_name, legal_entity_name, company_description,
      official_website, logo_url, country, state, city, registered_address,
      cin, gstin, founded_year, incorporation_date::text, operating_since::text,
      business_model, trading_environment, regulatory_status, company_status,
      verification_status, has_conflict, conflict_notes,
      last_verified_at::text, updated_at::text
     from public.companies
     where slug = $1
     limit 1`,
    [slug]
  );

  const company = companies[0];
  if (!company) return null;

  const [programmes, contacts, sources, metrics, verifications, coupons] =
    await Promise.all([
      queryDb<{
        id: string;
        programme_name: string;
        programme_slug: string;
        programme_type: string;
        description: string | null;
        evaluation_type: string | null;
        account_currency: string;
        profit_share_min: number | null;
        profit_share_max: number | null;
        payout_frequency: string | null;
        payout_method: string | null;
        refundable_fee: boolean | null;
        source_url: string | null;
        last_verified_at: string | null;
      }>(
        `select
          id, programme_name, programme_slug, programme_type, description,
          evaluation_type, account_currency, profit_share_min::float8,
          profit_share_max::float8, payout_frequency, payout_method,
          refundable_fee, source_url, last_verified_at::text
         from public.programmes
         where company_id = $1 and active = true
         order by programme_name asc`,
        [company.id]
      ),
      queryDb<{
        id: string;
        contact_type: string;
        contact_value: string;
        label: string | null;
        source_url: string | null;
      }>(
        `select id, contact_type, contact_value, label, source_url
         from public.company_contacts
         where company_id = $1
         order by contact_type asc`,
        [company.id]
      ),
      queryDb<{
        id: string;
        source_type: string;
        source_url: string;
        source_title: string | null;
        extracted_at: string;
        content_summary: string | null;
        verification_status: string;
      }>(
        `select id, source_type, source_url, source_title, extracted_at::text, content_summary, verification_status
         from public.company_sources
         where company_id = $1
         order by extracted_at desc`,
        [company.id]
      ),
      queryDb<{
        id: string;
        metric_name: string;
        metric_value: string;
        metric_unit: string | null;
        attribution: string;
        verification_status: string;
        source_url: string | null;
      }>(
        `select id, metric_name, metric_value, metric_unit, attribution, verification_status, source_url
         from public.company_metrics
         where company_id = $1
         order by created_at asc`,
        [company.id]
      ),
      queryDb<{
        id: string;
        verification_type: string;
        status: string;
        summary: string;
        discrepancy_details: string | null;
        evidence_url: string | null;
        checked_at: string;
      }>(
        `select id, verification_type, status, summary, discrepancy_details, evidence_url, checked_at::text
         from public.company_verifications
         where company_id = $1
         order by checked_at desc`,
        [company.id]
      ),
      queryDb<{
        id: string;
        coupon_code: string;
        discount_type: string;
        discount_value: number | null;
        description: string | null;
        expiry_date: string | null;
        terms: string | null;
        official_source_url: string | null;
      }>(
        `select id, coupon_code, discount_type, discount_value::float8, description, expiry_date::text, terms, official_source_url
         from public.coupons
         where company_id = $1
           and status = 'Active'
           and (expiry_date is null or expiry_date >= current_date)
         order by created_at desc`,
        [company.id]
      ),
    ]);

  const programmeIds = programmes.map((p) => p.id);
  const [phases, offers, rules, progInstruments] =
    programmeIds.length > 0
      ? await Promise.all([
          queryDb<{
            id: string;
            programme_id: string;
            phase_number: number;
            phase_name: string;
            profit_target: number | null;
            profit_target_type: string | null;
            max_daily_drawdown: number | null;
            max_total_drawdown: number | null;
            drawdown_type: string | null;
            min_trading_days: number | null;
            max_trading_days: number | null;
            time_limit_days: number | null;
            consistency_rule: string | null;
            notes: string | null;
          }>(
            `select
              id, programme_id, phase_number, phase_name,
              profit_target::float8, profit_target_type,
              max_daily_drawdown::float8, max_total_drawdown::float8,
              drawdown_type, min_trading_days, max_trading_days,
              time_limit_days, consistency_rule, notes
             from public.challenge_phases
             where programme_id = any($1::uuid[])
             order by phase_number asc`,
            [programmeIds]
          ),
          queryDb<{
            id: string;
            programme_id: string;
            account_size: number;
            account_currency: string;
            fee_amount: number | null;
            fee_currency: string;
            fee_includes_gst: boolean | null;
            original_fee: number | null;
            discounted_fee: number | null;
            source_url: string | null;
          }>(
            `select
              id, programme_id, account_size::float8, account_currency,
              fee_amount::float8, fee_currency, fee_includes_gst,
              original_fee::float8, discounted_fee::float8, source_url
             from public.account_offers
             where programme_id = any($1::uuid[]) and active = true
             order by account_size asc`,
            [programmeIds]
          ),
          queryDb<{
            programme_id: string;
            daily_drawdown_percent: number | null;
            maximum_drawdown_percent: number | null;
            drawdown_method: string | null;
            profit_target_percent: number | null;
            minimum_trading_days: number | null;
            maximum_trading_days: number | null;
            news_trading_allowed: boolean | null;
            overnight_trading_allowed: boolean | null;
            weekend_trading_allowed: boolean | null;
            algo_trading_allowed: boolean | null;
            copy_trading_allowed: boolean | null;
            ea_trading_allowed: boolean | null;
            hedging_allowed: boolean | null;
            stop_loss_required: boolean | null;
            maximum_open_positions: number | null;
            payout_cycle_days: number | null;
            payout_processing_days: number | null;
            minimum_payout: number | null;
            payout_currency: string | null;
            profit_split: string | null;
            refund_policy: string | null;
            additional_rules: string | null;
            source_url: string | null;
          }>(
            `select
              programme_id, daily_drawdown_percent::float8, maximum_drawdown_percent::float8,
              drawdown_method, profit_target_percent::float8, minimum_trading_days,
              maximum_trading_days, news_trading_allowed, overnight_trading_allowed,
              weekend_trading_allowed, algo_trading_allowed, copy_trading_allowed,
              ea_trading_allowed, hedging_allowed, stop_loss_required,
              maximum_open_positions, payout_cycle_days, payout_processing_days,
              minimum_payout::float8, payout_currency, profit_split, refund_policy,
              additional_rules, source_url
             from public.programme_rules
             where programme_id = any($1::uuid[])`,
            [programmeIds]
          ),
          queryDb<{ programme_id: string; code: string; name: string }>(
            `select pi.programme_id, i.code, i.name
             from public.programme_instruments pi
             join public.instruments i on i.id = pi.instrument_id
             where pi.programme_id = any($1::uuid[])
             order by i.name asc`,
            [programmeIds]
          ),
        ])
      : [[], [], [], []];

  const enrichedProgrammes = programmes.map((p) => ({
    ...p,
    phases: phases.filter((ph) => ph.programme_id === p.id),
    offers: offers.filter((o) => o.programme_id === p.id),
    rules: rules.find((r) => r.programme_id === p.id) ?? null,
    instruments: progInstruments.filter((i) => i.programme_id === p.id),
  }));

  return {
    company,
    programmes: enrichedProgrammes,
    contacts,
    sources,
    metrics,
    verifications,
    coupons,
  };
}
