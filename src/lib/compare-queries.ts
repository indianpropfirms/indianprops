import "server-only";
import { queryDb } from "@/lib/db";
import type {
  CompareCompany,
  CompareCoupon,
  CompareDataset,
  CompareOffer,
  ComparePhase,
  CompareProgramme,
  CompareRules,
  CompareSource,
  CompareVerification,
} from "@/lib/compare-types";

/**
 * Fetches the complete comparison dataset in a fixed number of parallel queries.
 * All filtering for model, capital, sorting and search happens in memory on the client,
 * so switching tabs never triggers additional database queries.
 * Only active INR programmes/offers of active companies are included.
 */
export async function getCompareData(): Promise<CompareDataset> {
  const [companies, programmes, offers, phases, rules, coupons, sources, verifications] =
    await Promise.all([
      queryDb<CompareCompany>(
        `select
           id, slug, name, brand_name, logo_url, official_website,
           verification_status, has_conflict, conflict_notes, last_verified_at::text
         from public.companies
         where company_status = 'Active'
         order by featured desc, name asc`
      ),
      queryDb<CompareProgramme>(
        `select
           p.id, p.company_id, p.programme_name, p.programme_slug, p.programme_type,
           p.profit_share_min::float8, p.profit_share_max::float8,
           p.payout_frequency, p.refundable_fee, p.source_url, p.last_verified_at::text
         from public.programmes p
         join public.companies c on c.id = p.company_id
         where p.active = true and c.company_status = 'Active' and p.account_currency = 'INR'
         order by p.programme_name asc`
      ),
      queryDb<CompareOffer>(
        `select
           ao.id, ao.programme_id, ao.account_size::float8, ao.account_currency,
           ao.fee_amount::float8, ao.fee_currency, ao.fee_includes_gst,
           ao.discounted_fee::float8, ao.source_url, ao.last_verified_at::text
         from public.account_offers ao
         join public.programmes p on p.id = ao.programme_id
         join public.companies c on c.id = p.company_id
         where ao.active = true and p.active = true and c.company_status = 'Active'
           and ao.account_currency = 'INR' and ao.fee_currency = 'INR'
         order by ao.account_size asc`
      ),
      queryDb<ComparePhase>(
        `select
           cp.programme_id, cp.phase_number, cp.phase_name,
           cp.profit_target::float8, cp.profit_target_type,
           cp.max_daily_drawdown::float8, cp.max_total_drawdown::float8,
           cp.drawdown_type, cp.min_trading_days, cp.max_trading_days, cp.time_limit_days
         from public.challenge_phases cp
         join public.programmes p on p.id = cp.programme_id
         join public.companies c on c.id = p.company_id
         where p.active = true and c.company_status = 'Active'
         order by cp.phase_number asc`
      ),
      queryDb<CompareRules>(
        `select
           pr.programme_id, pr.daily_drawdown_percent::float8,
           pr.maximum_drawdown_percent::float8, pr.drawdown_method,
           pr.profit_target_percent::float8, pr.minimum_trading_days,
           pr.maximum_trading_days, pr.payout_cycle_days, pr.profit_split,
           pr.refund_policy, pr.additional_rules, pr.source_url, pr.last_verified_at::text
         from public.programme_rules pr
         join public.programmes p on p.id = pr.programme_id
         join public.companies c on c.id = p.company_id
         where p.active = true and c.company_status = 'Active'`
      ),
      queryDb<CompareCoupon>(
        `select
           cp.company_id, cp.programme_id, cp.coupon_code, cp.discount_type,
           cp.discount_value::float8, cp.description, cp.expiry_date::text, cp.status,
           cp.official_source_url,
           (cp.status = 'Active' and (cp.expiry_date is null or cp.expiry_date >= current_date)) as is_valid_active
         from public.coupons cp
         join public.companies c on c.id = cp.company_id
         where c.company_status = 'Active'
         order by cp.created_at desc`
      ),
      queryDb<CompareSource>(
        `select
           cs.company_id, cs.programme_id, cs.source_type, cs.source_url,
           cs.source_title, cs.verification_status, cs.extracted_at::text
         from public.company_sources cs
         join public.companies c on c.id = cs.company_id
         where c.company_status = 'Active'
         order by cs.extracted_at desc`
      ),
      queryDb<CompareVerification>(
        `select
           cv.company_id, cv.verification_type, cv.status, cv.summary,
           cv.discrepancy_details, cv.evidence_url, cv.checked_at::text
         from public.company_verifications cv
         join public.companies c on c.id = cv.company_id
         where c.company_status = 'Active'
         order by cv.checked_at desc`
      ),
    ]);

  return {
    companies,
    programmes,
    offers,
    phases,
    rules,
    coupons,
    sources,
    verifications,
  };
}
