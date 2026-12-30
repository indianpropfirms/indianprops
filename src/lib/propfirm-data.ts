import "server-only";
import { queryDb } from "@/lib/db";

export type PortalCompany = {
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
  business_model: string;
  trading_environment: string;
  last_verified_at: string | null;
  updated_at: string;
};

export type PortalProfileDetails = {
  short_description: string | null;
  operating_countries: string | null;
  payment_methods: string | null;
  supported_platforms: string | null;
  support_availability: string | null;
  minimum_age: number | null;
  restricted_countries: string | null;
  terms_url: string | null;
  refund_policy: string | null;
  general_faq: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  social_links: Record<string, string>;
};

export type PortalContact = {
  id: string;
  contact_type: string;
  contact_value: string;
  label: string | null;
  source_url: string | null;
};

export type PortalOffer = {
  id: string;
  programme_id: string;
  account_size: number;
  fee_amount: number | null;
  original_fee: number | null;
  discounted_fee: number | null;
  fee_includes_gst: boolean | null;
  active: boolean;
  source_url: string | null;
};

export type PortalPhase = {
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
};

export type PortalRules = {
  id: string;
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
};

export type PortalProgramme = {
  id: string;
  programme_name: string;
  programme_slug: string;
  programme_type: string;
  description: string | null;
  evaluation_type: string | null;
  profit_share_min: number | null;
  profit_share_max: number | null;
  payout_frequency: string | null;
  payout_method: string | null;
  refundable_fee: boolean | null;
  active: boolean;
  source_url: string | null;
  offers: PortalOffer[];
  phases: PortalPhase[];
  rules: PortalRules | null;
};

export type PortalMetric = {
  id: string;
  metric_name: string;
  metric_value: string;
  metric_unit: string | null;
  attribution: string;
  source_url: string | null;
  last_verified_at: string | null;
};

export type PortalChangeRequest = {
  id: string;
  entity_type: string;
  entity_id: string | null;
  action: string;
  payload: Record<string, unknown>;
  previous_value: Record<string, unknown> | null;
  status: string;
  submitted_note: string | null;
  reviewed_by: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export async function getFirmProfileData(companyId: string): Promise<{
  company: PortalCompany;
  details: PortalProfileDetails | null;
  contacts: PortalContact[];
}> {
  const [companies, details, contacts] = await Promise.all([
    queryDb<PortalCompany>(
      `select id, name, slug, brand_name, legal_entity_name, company_description,
              official_website, logo_url, country, state, city, registered_address,
              cin, gstin, founded_year, business_model, trading_environment,
              last_verified_at::text, updated_at::text
       from public.companies where id = $1`,
      [companyId]
    ),
    queryDb<PortalProfileDetails>(
      `select short_description, operating_countries, payment_methods,
              supported_platforms, support_availability, minimum_age,
              restricted_countries, terms_url, refund_policy, general_faq,
              contact_email, contact_phone, social_links
       from public.firm_profile_details where company_id = $1`,
      [companyId]
    ),
    queryDb<PortalContact>(
      `select id, contact_type, contact_value, label, source_url
       from public.company_contacts where company_id = $1
       order by contact_type, contact_value`,
      [companyId]
    ),
  ]);

  return {
    company: companies[0],
    details: details[0] ?? null,
    contacts,
  };
}

export async function getFirmProgrammesData(
  companyId: string
): Promise<PortalProgramme[]> {
  const [programmes, offers, phases, rules] = await Promise.all([
    queryDb<Omit<PortalProgramme, "offers" | "phases" | "rules">>(
      `select id, programme_name, programme_slug, programme_type, description,
              evaluation_type, profit_share_min::float8, profit_share_max::float8,
              payout_frequency, payout_method, refundable_fee, active, source_url
       from public.programmes
       where company_id = $1
       order by programme_type, programme_name`,
      [companyId]
    ),
    queryDb<PortalOffer>(
      `select o.id, o.programme_id, o.account_size::float8,
              o.fee_amount::float8, o.original_fee::float8,
              o.discounted_fee::float8, o.fee_includes_gst, o.active, o.source_url
       from public.account_offers o
       join public.programmes p on p.id = o.programme_id
       where p.company_id = $1
       order by o.account_size asc`,
      [companyId]
    ),
    queryDb<PortalPhase>(
      `select ph.id, ph.programme_id, ph.phase_number, ph.phase_name,
              ph.profit_target::float8, ph.profit_target_type,
              ph.max_daily_drawdown::float8, ph.max_total_drawdown::float8,
              ph.drawdown_type, ph.min_trading_days, ph.max_trading_days,
              ph.time_limit_days, ph.consistency_rule, ph.notes
       from public.challenge_phases ph
       join public.programmes p on p.id = ph.programme_id
       where p.company_id = $1
       order by ph.phase_number asc`,
      [companyId]
    ),
    queryDb<PortalRules>(
      `select r.id, r.programme_id, r.daily_drawdown_percent::float8,
              r.maximum_drawdown_percent::float8, r.drawdown_method,
              r.profit_target_percent::float8, r.minimum_trading_days,
              r.maximum_trading_days, r.news_trading_allowed,
              r.overnight_trading_allowed, r.weekend_trading_allowed,
              r.algo_trading_allowed, r.copy_trading_allowed, r.ea_trading_allowed,
              r.hedging_allowed, r.stop_loss_required, r.maximum_open_positions,
              r.payout_cycle_days, r.payout_processing_days,
              r.minimum_payout::float8, r.payout_currency, r.profit_split,
              r.refund_policy, r.additional_rules, r.source_url
       from public.programme_rules r
       join public.programmes p on p.id = r.programme_id
       where p.company_id = $1`,
      [companyId]
    ),
  ]);

  return programmes.map((p) => ({
    ...p,
    offers: offers.filter((o) => o.programme_id === p.id),
    phases: phases.filter((ph) => ph.programme_id === p.id),
    rules: rules.find((r) => r.programme_id === p.id) ?? null,
  }));
}

export async function getFirmMetricsData(companyId: string) {
  return queryDb<PortalMetric>(
    `select id, metric_name, metric_value, metric_unit, attribution,
            source_url, last_verified_at::text
     from public.company_metrics
     where company_id = $1
     order by metric_name asc`,
    [companyId]
  );
}

export async function getFirmChangeRequests(companyId: string) {
  return queryDb<PortalChangeRequest>(
    `select id, entity_type, entity_id, action, payload, previous_value, status,
            submitted_note, reviewed_by, review_notes, reviewed_at::text,
            created_at::text
     from public.firm_change_requests
     where company_id = $1
     order by created_at desc
     limit 100`,
    [companyId]
  );
}
