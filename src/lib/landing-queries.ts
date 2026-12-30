import "server-only";
import { queryDb } from "@/lib/db";

/**
 * Lightweight directory rows for the landing page: one small query per firm,
 * no heavy JSONB or source snapshots. Only fields the landing sections render.
 */
export type LandingFirm = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  business_model: string;
  featured: boolean;
  programme_types: string[];
  min_fee: number | null;
  max_profit_share: number | null;
  active_coupon_code: string | null;
};

export type LandingCoupon = {
  coupon_code: string;
  discount_label: string | null;
  description: string | null;
  terms: string | null;
  expiry_date: string | null;
  firm_slug: string;
  firm_name: string;
  logo_url: string | null;
};

export type LandingStats = {
  firms: number;
  programmes: number;
  offers: number;
  min_fee: number | null;
  max_profit_share: number | null;
};

export type LandingData = {
  firms: LandingFirm[];
  coupons: LandingCoupon[];
  stats: LandingStats;
};

/** One batched set of queries for everything the landing page renders. */
export async function getLandingData(): Promise<LandingData> {
  const [firms, coupons, stats] = await Promise.all([
    queryDb<LandingFirm>(
      `select
         c.id, c.slug, c.name, c.logo_url, c.business_model, c.featured,
         coalesce(
           (select array_agg(distinct p.programme_type order by p.programme_type)
            from public.programmes p
            where p.company_id = c.id and p.active = true),
           array[]::text[]
         ) as programme_types,
         (select min(ao.fee_amount)::float8
          from public.programmes p
          join public.account_offers ao on ao.programme_id = p.id
          where p.company_id = c.id and p.active = true
            and ao.active = true and ao.fee_amount is not null) as min_fee,
         (select max(p2.profit_share_max)::float8
          from public.programmes p2
          where p2.company_id = c.id and p2.active = true
            and p2.profit_share_max is not null) as max_profit_share,
         (select cp.coupon_code
          from public.coupons cp
          where cp.company_id = c.id and cp.status = 'Active'
            and (cp.expiry_date is null or cp.expiry_date >= current_date)
          order by cp.created_at desc limit 1) as active_coupon_code
       from public.companies c
       where c.company_status = 'Active'
       order by c.featured desc, c.name asc`
    ),
    queryDb<LandingCoupon>(
      `select
         cp.coupon_code,
         (select case
            when cp.discount_type = 'percent' and cp.discount_value is not null
              then cp.discount_value::int || '% OFF'
            when cp.discount_type = 'flat' and cp.discount_value is not null
              then '₹' || cp.discount_value::int || ' OFF'
            else cp.description
          end) as discount_label,
         cp.description, cp.terms, cp.expiry_date::text,
         c.slug as firm_slug, c.name as firm_name, c.logo_url
       from public.coupons cp
       join public.companies c on c.id = cp.company_id
       where cp.status = 'Active'
         and (cp.expiry_date is null or cp.expiry_date >= current_date)
       order by cp.created_at desc`
    ),
    queryDb<LandingStats>(
      `select
         (select count(*) from public.companies
          where company_status = 'Active')::int as firms,
         (select count(*) from public.programmes
          where active = true)::int as programmes,
         (select count(*)
          from public.account_offers ao
          join public.programmes p on p.id = ao.programme_id
          where ao.active = true and p.active = true)::int as offers,
         (select min(ao.fee_amount)::float8
          from public.account_offers ao
          join public.programmes p on p.id = ao.programme_id
          where ao.active = true and ao.fee_amount is not null) as min_fee,
         (select max(p.profit_share_max)::float8
          from public.programmes p
          where p.active = true and p.profit_share_max is not null) as max_profit_share`
    ),
  ]);

  return { firms, coupons, stats: stats[0] ?? { firms: 0, programmes: 0, offers: 0, min_fee: null, max_profit_share: null } };
}
