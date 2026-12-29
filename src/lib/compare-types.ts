export type CompareCompany = {
  id: string;
  slug: string;
  name: string;
  brand_name: string;
  logo_url: string | null;
  official_website: string | null;
  verification_status: string;
  has_conflict: boolean;
  conflict_notes: string | null;
  last_verified_at: string | null;
};

export type CompareProgramme = {
  id: string;
  company_id: string;
  programme_name: string;
  programme_slug: string;
  programme_type: string;
  evaluation_type: string | null;
  profit_share_min: number | null;
  profit_share_max: number | null;
  payout_frequency: string | null;
  refundable_fee: boolean | null;
  source_url: string | null;
  last_verified_at: string | null;
};

export type CompareOffer = {
  id: string;
  programme_id: string;
  account_size: number;
  account_currency: string;
  fee_amount: number | null;
  fee_currency: string;
  fee_includes_gst: boolean | null;
  discounted_fee: number | null;
  source_url: string | null;
  last_verified_at: string | null;
};

export type ComparePhase = {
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
};

export type CompareRules = {
  programme_id: string;
  daily_drawdown_percent: number | null;
  maximum_drawdown_percent: number | null;
  drawdown_method: string | null;
  profit_target_percent: number | null;
  minimum_trading_days: number | null;
  maximum_trading_days: number | null;
  payout_cycle_days: number | null;
  profit_split: string | null;
  refund_policy: string | null;
  additional_rules: string | null;
  source_url: string | null;
  last_verified_at: string | null;
};

export type CompareCoupon = {
  company_id: string;
  programme_id: string | null;
  coupon_code: string;
  discount_type: string;
  discount_value: number | null;
  description: string | null;
  expiry_date: string | null;
  status: string;
  official_source_url: string | null;
  is_valid_active: boolean;
};

export type CompareDataset = {
  companies: CompareCompany[];
  programmes: CompareProgramme[];
  offers: CompareOffer[];
  phases: ComparePhase[];
  rules: CompareRules[];
  coupons: CompareCoupon[];
};

export type ResolvedOffer = {
  programmeName: string;
  programmeType: string;
  evaluationType: string | null;
  feeAmount: number | null;
  feeIncludesGst: boolean | null;
  offerSourceUrl: string | null;
  profitTarget: string;
  dailyDrawdown: string;
  maximumDrawdown: string;
  drawdownType: string;
  drawdownTypeDetail: string | null;
  profitSplit: string;
  minimumTradingDays: string;
  maximumTradingDays: string;
  payoutFrequency: string;
  feeRefund: string;
  coupon: string;
  couponNote: string | null;
  // Numeric keys for sorting (null when undisclosed)
  sortFee: number | null;
  sortProfitShare: number | null;
  sortDailyDrawdown: number | null;
  sortMaximumDrawdown: number | null;
};

export type ComparisonRow = {
  rowKey: string;
  companyId: string;
  slug: string;
  name: string;
  brandName: string;
  programmeLabel: string | null;
  logoUrl: string | null;
  officialWebsite: string | null;
  hasConflict: boolean;
  conflictNotes: string | null;
  matches: ResolvedOffer[];
  sortFee: number | null;
  sortProfitShare: number | null;
  sortDailyDrawdown: number | null;
  sortMaximumDrawdown: number | null;
};

export type ModelTab = {
  key: string;
  label: string;
  programmeTypes: string[];
};
