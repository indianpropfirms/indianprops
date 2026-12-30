import "server-only";
import { queryDb } from "@/lib/db";

export type FirmDashboardStats = {
  programmeCount: number;
  accountSizeCount: number;
  registeredUsers: string | null;
  totalPayouts: string | null;
  totalPayoutAmount: string | null;
  latestPayoutDate: string | null;
  profileCompletion: number;
  pendingChanges: number;
  pendingPayoutApprovals: number;
  activeCoupons: number;
};

/**
 * All dashboard figures are strictly scoped to a single company_id.
 */
export async function getFirmDashboardStats(
  companyId: string
): Promise<FirmDashboardStats> {
  const [counts, metricRows, pendingRows, payoutRows, profileRows] =
    await Promise.all([
      queryDb<{
        programme_count: number;
        account_size_count: number;
        active_coupons: number;
      }>(
        `select
           (select count(*)::int from public.programmes
             where company_id = $1 and active = true) as programme_count,
           (select count(distinct o.account_size)::int
             from public.account_offers o
             join public.programmes p on p.id = o.programme_id
             where p.company_id = $1 and p.active = true) as account_size_count,
           (select count(*)::int from public.coupons
             where company_id = $1 and status = 'Active'
               and (expiry_date is null or expiry_date >= current_date)) as active_coupons`,
        [companyId]
      ),
      queryDb<{ metric_name: string; metric_value: string; metric_unit: string | null }>(
        `select metric_name, metric_value, metric_unit
         from public.company_metrics
         where company_id = $1
           and metric_name in (
             'registered_users', 'total_payouts', 'total_payout_amount',
             'latest_payout_date'
           )`,
        [companyId]
      ),
      queryDb<{ pending: number }>(
        `select count(*)::int as pending
         from public.firm_change_requests
         where company_id = $1 and status = 'Pending'`,
        [companyId]
      ),
      queryDb<{ pending: number; latest_date: string | null }>(
        `select
           count(*) filter (where public_approval = 'Pending')::int as pending,
           max(payout_date)::text as latest_date
         from public.firm_payout_reports
         where company_id = $1`,
        [companyId]
      ),
      queryDb<{
        name: string | null;
        brand_name: string | null;
        logo_url: string | null;
        company_description: string | null;
        official_website: string | null;
        founded_year: number | null;
        contact_count: number;
        source_count: number;
        details_complete: number;
        programme_with_offers: number;
        programme_with_rules: number;
      }>(
        `select
           c.name, c.brand_name, c.logo_url, c.company_description,
           c.official_website, c.founded_year,
           (select count(*)::int from public.company_contacts
             where company_id = c.id) as contact_count,
           (select count(*)::int from public.company_sources
             where company_id = c.id) as source_count,
           (select count(*)::int from public.firm_profile_details d
             where d.company_id = c.id
               and coalesce(d.short_description, '') <> ''
               and coalesce(d.contact_email, '') <> ''
               and coalesce(d.terms_url, '') <> '') as details_complete,
           (select count(distinct p.id)::int
             from public.programmes p
             join public.account_offers o on o.programme_id = p.id
             where p.company_id = c.id and p.active = true) as programme_with_offers,
           (select count(distinct p.id)::int
             from public.programmes p
             join public.programme_rules r on r.programme_id = p.id
             where p.company_id = c.id and p.active = true) as programme_with_rules
         from public.companies c
         where c.id = $1`,
        [companyId]
      ),
    ]);

  const metrics = new Map(metricRows.map((m) => [m.metric_name, m.metric_value]));
  const p = profileRows[0];
  let filled = 0;
  const total = 10;
  if (p?.name) filled++;
  if (p?.brand_name) filled++;
  if (p?.logo_url) filled++;
  if (p?.company_description) filled++;
  if (p?.official_website) filled++;
  if (p?.founded_year) filled++;
  if ((p?.contact_count ?? 0) > 0) filled++;
  if ((p?.source_count ?? 0) > 0) filled++;
  if ((p?.details_complete ?? 0) > 0) filled++;
  if ((p?.programme_with_offers ?? 0) > 0 && (p?.programme_with_rules ?? 0) > 0) {
    filled++;
  }

  const payoutMetric = metricRows.find((m) => m.metric_name === "total_payouts");
  const payoutAmount = metricRows.find(
    (m) => m.metric_name === "total_payout_amount"
  );

  return {
    programmeCount: counts[0]?.programme_count ?? 0,
    accountSizeCount: counts[0]?.account_size_count ?? 0,
    registeredUsers: metrics.get("registered_users") ?? null,
    totalPayouts: payoutMetric
      ? `${payoutMetric.metric_value}${payoutMetric.metric_unit ? ` ${payoutMetric.metric_unit}` : ""}`
      : null,
    totalPayoutAmount: payoutAmount
      ? `${payoutAmount.metric_value}${payoutAmount.metric_unit ? ` ${payoutAmount.metric_unit}` : ""}`
      : null,
    latestPayoutDate: payoutRows[0]?.latest_date ?? null,
    profileCompletion: Math.round((filled / total) * 100),
    pendingChanges: pendingRows[0]?.pending ?? 0,
    pendingPayoutApprovals: payoutRows[0]?.pending ?? 0,
    activeCoupons: counts[0]?.active_coupons ?? 0,
  };
}
