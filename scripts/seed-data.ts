export type SeedInstrument = {
  code: string;
  name: string;
  category: string;
};

export type SeedCompany = {
  slug: string;
  name: string;
  brand_name: string;
  legal_entity_name: string | null;
  company_description: string;
  official_website: string;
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
  business_model:
    | "Traditional proprietary trading"
    | "Simulated trading evaluation"
    | "Simulated evaluation with performance rewards"
    | "Research-based evaluation lab"
    | "Funded trader programme"
    | "Other";
  trading_environment: "Live" | "Simulated" | "Hybrid" | "Unknown";
  regulatory_status: string;
  company_status: "Active" | "Inactive" | "Suspended" | "Unknown";
  verification_status:
    | "Unverified"
    | "Information sourced"
    | "Partially verified"
    | "Verified"
    | "Under review";
  featured: boolean;
  has_conflict: boolean;
  conflict_notes: string | null;
  contacts: Array<{
    contact_type:
      | "email"
      | "phone"
      | "support_url"
      | "discord"
      | "telegram"
      | "twitter"
      | "instagram"
      | "linkedin"
      | "youtube"
      | "address"
      | "other";
    contact_value: string;
    label: string;
    source_url: string;
  }>;
  sources: Array<{
    source_type:
      | "Official website"
      | "Official pricing page"
      | "Official programme rules"
      | "Official terms"
      | "Official payout page"
      | "Government record"
      | "Other";
    source_url: string;
    source_title: string;
    content_summary: string;
    source_snapshot: Record<string, unknown>;
  }>;
  metrics: Array<{
    metric_name:
      | "founded_year"
      | "participants"
      | "registered_users"
      | "active_traders"
      | "accounts_created"
      | "total_payouts"
      | "total_payout_amount"
      | "research_capital_allocated"
      | "campus_partnerships"
      | "other";
    metric_value: string;
    metric_unit: string | null;
    attribution:
      | "Company reported"
      | "Independently verified"
      | "Public record"
      | "User reported";
    verification_status:
      | "Unverified"
      | "Information sourced"
      | "Partially verified"
      | "Verified"
      | "Under review";
    source_url: string;
  }>;
  verifications: Array<{
    verification_type: string;
    status:
      | "Unverified"
      | "Information sourced"
      | "Partially verified"
      | "Verified"
      | "Under review"
      | "Conflict flagged";
    summary: string;
    discrepancy_details: string | null;
    evidence_url: string | null;
  }>;
  programmes: Array<{
    programme_slug: string;
    programme_name: string;
    programme_type:
      | "Instant"
      | "1-Step"
      | "2-Step"
      | "3-Step"
      | "Classic"
      | "FastTrack"
      | "ProTrack"
      | "Multiplier"
      | "Research Programme"
      | "Other";
    description: string;
    evaluation_type: string;
    account_currency: string;
    profit_share_min: number | null;
    profit_share_max: number | null;
    payout_frequency: string | null;
    payout_method: string | null;
    refundable_fee: boolean | null;
    source_url: string;
    instruments: string[];
    phases: Array<{
      phase_number: number;
      phase_name: string;
      profit_target: number | null;
      profit_target_type: "percent" | "points" | "amount" | "none" | "other" | null;
      max_daily_drawdown: number | null;
      max_total_drawdown: number | null;
      drawdown_type: string | null;
      min_trading_days: number | null;
      max_trading_days: number | null;
      time_limit_days: number | null;
      consistency_rule: string | null;
      notes: string | null;
    }>;
    offers: Array<{
      account_size: number;
      account_currency: string;
      fee_amount: number | null;
      fee_currency: string;
      fee_includes_gst: boolean | null;
      original_fee: number | null;
      discounted_fee: number | null;
      source_url: string;
    }>;
    rules: {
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
      source_url: string;
    };
  }>;
  coupons: Array<{
    programme_slug: string | null;
    coupon_code: string;
    discount_type: "percent" | "flat" | "other";
    discount_value: number | null;
    description: string;
    expiry_date: string | null;
    terms: string | null;
    official_source_url: string;
    status: "Active" | "Expired" | "Unverified" | "Disabled";
  }>;
};

export const INSTRUMENTS: SeedInstrument[] = [
  { code: "NIFTY", name: "NIFTY 50", category: "Indian Indices" },
  { code: "BANKNIFTY", name: "BANK NIFTY", category: "Indian Indices" },
  { code: "SENSEX", name: "SENSEX", category: "Indian Indices" },
  { code: "FINNIFTY", name: "FIN NIFTY", category: "Indian Indices" },
  { code: "INDIAN_STOCKS", name: "Indian Stocks (NSE/BSE)", category: "Equities" },
  { code: "STOCK_OPTIONS", name: "Stock Options (NSE F&O)", category: "Derivatives" },
  { code: "FOREX", name: "Forex", category: "Currencies" },
  { code: "INDICES", name: "Global Indices", category: "Indices" },
  { code: "COMMODITIES", name: "Commodities", category: "Commodities" },
  { code: "CRYPTO", name: "Crypto", category: "Digital Assets" },
  { code: "FUTURES", name: "Futures", category: "Derivatives" },
  { code: "OTHER", name: "Other", category: "Other" },
];

export const SEED_COMPANIES: SeedCompany[] = [
  {
    slug: "propatrade",
    name: "PropaTrade",
    brand_name: "PropaTrade",
    legal_entity_name: "PropaTrade Education Private Limited",
    company_description:
      "Simulated Proprietary Research and Stipend Program (SPRSP) operating in a 100% simulated environment with Allocated Research Capital and performance-based research stipends (subject to TDS).",
    official_website: "https://www.propatrade.com/",
    logo_url: "/logos/propatrade.png",
    country: "India",
    state: "Andhra Pradesh",
    city: "Tirupati",
    registered_address: "Tirupati, Andhra Pradesh, India",
    cin: "U85500AP2026PTC125374",
    gstin: "37AAQCP9565N1Z7",
    founded_year: 2026,
    incorporation_date: null,
    operating_since: null,
    business_model: "Research-based evaluation lab",
    trading_environment: "Simulated",
    regulatory_status:
      "Not SEBI-registered. Explicitly states it is not a broker, investment adviser, research analyst, or portfolio manager.",
    company_status: "Active",
    verification_status: "Partially verified",
    featured: true,
    has_conflict: true,
    conflict_notes:
      "Website Terms & Contact list PropaTrade Education Private Limited (CIN U85500AP2026PTC125374). Dashboard subdomain (app.propatrade.com) timed out during automated check; dashboard operator entity requires manual verification. Also note website banner coupon UPGRADED20 ended 20 Dec 2026.",
    contacts: [
      {
        contact_type: "support_url",
        contact_value: "https://www.propatrade.com/contact",
        label: "Contact & 24/7 Live Chat",
        source_url: "https://www.propatrade.com/contact",
      },
      {
        contact_type: "telegram",
        contact_value: "https://t.me/propatradeofficial",
        label: "Telegram",
        source_url: "https://www.propatrade.com/",
      },
      {
        contact_type: "twitter",
        contact_value: "https://x.com/PropaTrade",
        label: "X (Twitter)",
        source_url: "https://www.propatrade.com/",
      },
      {
        contact_type: "instagram",
        contact_value: "https://www.instagram.com/propatradeindia",
        label: "Instagram",
        source_url: "https://www.propatrade.com/",
      },
      {
        contact_type: "youtube",
        contact_value: "https://www.youtube.com/@PropaTrade-official",
        label: "YouTube",
        source_url: "https://www.propatrade.com/",
      },
    ],
    sources: [
      {
        source_type: "Official website",
        source_url: "https://www.propatrade.com/",
        source_title: "PropaTrade Homepage & Pricing Section",
        content_summary:
          "Published SPRSP model, 2-Step ProTrack & FastTrack rules, ₹10L fee examples, and reported metrics.",
        source_snapshot: {
          checked_at: "2026-12-28",
          programs: ["2-Step ProTrack", "2-Step FastTrack"],
          account_sizes: ["1L", "5L", "10L", "25L", "50L"],
          default_10l_fees: { protrack: 25850, fasttrack: 18259, includes_gst: true },
        },
      },
      {
        source_type: "Official terms",
        source_url: "https://www.propatrade.com/legal/terms-of-service",
        source_title: "PropaTrade Terms of Service",
        content_summary:
          "Confirms PropaTrade Education Private Limited, CIN U85500AP2026PTC125374, contractor model, simulated environment, and research stipends.",
        source_snapshot: {
          checked_at: "2026-12-28",
          legal_entity: "PropaTrade Education Private Limited",
          cin: "U85500AP2026PTC125374",
          effective_date: "2026-07-23",
        },
      },
      {
        source_type: "Official programme rules",
        source_url: "https://www.propatrade.com/faq",
        source_title: "PropaTrade FAQ",
        content_summary:
          "Covers ProTrack, FastTrack, Boost add-on, TDS on stipends, and simulated trading rules.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
    ],
    metrics: [
      {
        metric_name: "registered_users",
        metric_value: "9847+",
        metric_unit: "traders and learners",
        attribution: "Company reported",
        verification_status: "Information sourced",
        source_url: "https://www.propatrade.com/",
      },
      {
        metric_name: "active_traders",
        metric_value: "9842",
        metric_unit: "active traders",
        attribution: "Company reported",
        verification_status: "Information sourced",
        source_url: "https://www.propatrade.com/",
      },
      {
        metric_name: "research_capital_allocated",
        metric_value: "5.7 Cr",
        metric_unit: "INR (virtual)",
        attribution: "Company reported",
        verification_status: "Information sourced",
        source_url: "https://www.propatrade.com/",
      },
      {
        metric_name: "campus_partnerships",
        metric_value: "40+",
        metric_unit: "campus partners",
        attribution: "Company reported",
        verification_status: "Information sourced",
        source_url: "https://www.propatrade.com/",
      },
    ],
    verifications: [
      {
        verification_type: "Legal entity check",
        status: "Conflict flagged",
        summary:
          "PropaTrade Education Private Limited (CIN U85500AP2026PTC125374, GSTIN 37AAQCP9565N1Z7) published on website.",
        discrepancy_details:
          "app.propatrade.com timed out during automated fetch; dashboard operator entity needs manual verification.",
        evidence_url: "https://www.propatrade.com/legal/terms-of-service",
      },
      {
        verification_type: "Regulatory check",
        status: "Information sourced",
        summary:
          "Explicitly disclaims SEBI registration; operates simulated research & performance-based stipend model.",
        discrepancy_details: null,
        evidence_url: "https://www.propatrade.com/about",
      },
    ],
    programmes: [
      {
        programme_slug: "2-step-protrack",
        programme_name: "2-Step ProTrack",
        programme_type: "ProTrack",
        description:
          "Two-phase simulated research evaluation leading to Certified Research Consultant status with performance-based stipends.",
        evaluation_type: "2-Step Simulated Research Evaluation",
        account_currency: "INR",
        profit_share_min: 70,
        profit_share_max: 85,
        payout_frequency: "First after 25 trading days, then monthly (Standard) or 10 trading days, then bi-weekly (Boost)",
        payout_method: "UPI / Indian Bank Transfer (TDS deducted)",
        refundable_fee: false,
        source_url: "https://www.propatrade.com/",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX", "INDIAN_STOCKS", "STOCK_OPTIONS"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Phase 1 Evaluation",
            profit_target: 10,
            profit_target_type: "percent",
            max_daily_drawdown: 5,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: 90,
            consistency_rule: null,
            notes: "Option selling disallowed on 1L, allowed on 5L–2Cr. Overnight/weekend holding allowed. Stop-loss optional.",
          },
          {
            phase_number: 2,
            phase_name: "Phase 2 Verification",
            profit_target: 5,
            profit_target_type: "percent",
            max_daily_drawdown: 5,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: 45,
            consistency_rule: null,
            notes: "Funded Consultant stage adds mandatory SL within 120s (hard breach) and 2% max open risk.",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 3399, fee_currency: "INR", fee_includes_gst: true, original_fee: 4800, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 500000, account_currency: "INR", fee_amount: 8299, fee_currency: "INR", fee_includes_gst: true, original_fee: 12000, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 16599, fee_currency: "INR", fee_includes_gst: true, original_fee: 23500, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 2500000, account_currency: "INR", fee_amount: 31623, fee_currency: "INR", fee_includes_gst: true, original_fee: 41542, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 5000000, account_currency: "INR", fee_amount: 42597, fee_currency: "INR", fee_includes_gst: true, original_fee: 83084, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 10000000, account_currency: "INR", fee_amount: 68321, fee_currency: "INR", fee_includes_gst: true, original_fee: 166168, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 20000000, account_currency: "INR", fee_amount: 136643, fee_currency: "INR", fee_includes_gst: true, original_fee: 332337, discounted_fee: null, source_url: "https://www.propatrade.com/" },
        ],
        rules: {
          daily_drawdown_percent: 5,
          maximum_drawdown_percent: 10,
          drawdown_method: "Static",
          profit_target_percent: 10,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: true,
          weekend_trading_allowed: true,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: true,
          maximum_open_positions: null,
          payout_cycle_days: 25,
          payout_processing_days: null,
          minimum_payout: 1000,
          payout_currency: "INR",
          profit_split: "Up to 70% (Standard) / up to 85% (Boost)",
          refund_policy: "Non-refundable (48h unused goodwill & duplicate payment exceptions only)",
          additional_rules: "Funded Consultant stage: mandatory SL within 120s (hard breach), 2% max open risk (waived for first 3 withdrawals). 25L/50L/1Cr/2Cr fees stored incl. 18% GST total. Boost add-on enables 10 trading days first stipend then bi-weekly.",
          source_url: "https://www.propatrade.com/usage-guidelines",
        },
      },
      {
        programme_slug: "2-step-fasttrack",
        programme_name: "2-Step FastTrack",
        programme_type: "FastTrack",
        description:
          "Lower-fee 2-step simulated research evaluation track with standard stipend eligibility.",
        evaluation_type: "2-Step Simulated Research Evaluation",
        account_currency: "INR",
        profit_share_min: null,
        profit_share_max: 70,
        payout_frequency: "First after 15 trading days, then bi-weekly (Standard) or Daily (Boost)",
        payout_method: "UPI / Indian Bank Transfer (TDS deducted)",
        refundable_fee: false,
        source_url: "https://www.propatrade.com/",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX", "INDIAN_STOCKS", "STOCK_OPTIONS"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Phase 1 Evaluation",
            profit_target: 8,
            profit_target_type: "percent",
            max_daily_drawdown: 3,
            max_total_drawdown: 8,
            drawdown_type: "Static",
            min_trading_days: 0,
            max_trading_days: null,
            time_limit_days: 90,
            consistency_rule: null,
            notes: "Option selling disallowed on 1L, allowed on 5L–50L. Overnight/weekend holding allowed. Stop-loss optional.",
          },
          {
            phase_number: 2,
            phase_name: "Phase 2 Verification",
            profit_target: 6,
            profit_target_type: "percent",
            max_daily_drawdown: 3,
            max_total_drawdown: 8,
            drawdown_type: "Static",
            min_trading_days: 0,
            max_trading_days: null,
            time_limit_days: 45,
            consistency_rule: null,
            notes: "Funded Consultant stage adds mandatory SL within 120s (soft breach) and 1% max floating loss (soft breach).",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 3739, fee_currency: "INR", fee_includes_gst: true, original_fee: 5280, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 500000, account_currency: "INR", fee_amount: 9129, fee_currency: "INR", fee_includes_gst: true, original_fee: 13200, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 18259, fee_currency: "INR", fee_includes_gst: true, original_fee: 25850, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 2500000, account_currency: "INR", fee_amount: 34785, fee_currency: "INR", fee_includes_gst: true, original_fee: 45696, discounted_fee: null, source_url: "https://www.propatrade.com/" },
          { account_size: 5000000, account_currency: "INR", fee_amount: 46857, fee_currency: "INR", fee_includes_gst: true, original_fee: 91392, discounted_fee: null, source_url: "https://www.propatrade.com/" },
        ],
        rules: {
          daily_drawdown_percent: 3,
          maximum_drawdown_percent: 8,
          drawdown_method: "Static",
          profit_target_percent: 8,
          minimum_trading_days: 0,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: true,
          weekend_trading_allowed: true,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: true,
          maximum_open_positions: null,
          payout_cycle_days: 15,
          payout_processing_days: null,
          minimum_payout: 1000,
          payout_currency: "INR",
          profit_split: "Up to 70%",
          refund_policy: "Non-refundable (48h unused goodwill & duplicate payment exceptions only)",
          additional_rules: "Funded Consultant stage: mandatory SL within 120s (soft breach), 1% max floating loss (soft breach). 25L/50L fees stored incl. 18% GST total (base ₹29,479 / ₹39,709 + 18% GST). Boost add-on enables daily stipends.",
          source_url: "https://www.propatrade.com/usage-guidelines",
        },
      },
    ],
    coupons: [
      {
        programme_slug: null,
        coupon_code: "UPGRADED20",
        discount_type: "percent",
        discount_value: 20,
        description: "Upgrade Offer: 20% OFF on all account sizes (banner states Ends 20 Dec).",
        expiry_date: "2026-12-20",
        terms: "Banner states Ends 20 Dec, 11:59 PM IST.",
        official_source_url: "https://www.propatrade.com/",
        status: "Expired",
      },
    ],
  },
  {
    slug: "bharath-funded-trader",
    name: "Bharath Funded Trader",
    brand_name: "Bharath Funded Trader (BFT)",
    legal_entity_name: "Bharath Funded Trader Edutech Services Pvt. Ltd.",
    company_description:
      "Simulated prop-firm evaluation platform for Indian intraday traders of NIFTY, BANKNIFTY, SENSEX, and 200+ NSE F&O stocks with INR fees and payouts.",
    official_website: "https://bharathfundedtrader.com/",
    logo_url: "/logos/bharath-funded-trader.png",
    country: "India",
    state: "Maharashtra",
    city: "Mumbai",
    registered_address: "302, floor-3, oval house, british lane, mumbai, 400001",
    cin: null,
    gstin: null,
    founded_year: 2023,
    incorporation_date: "2024-02-01",
    operating_since: null,
    business_model: "Simulated trading evaluation",
    trading_environment: "Simulated",
    regulatory_status:
      "Not a stock broker, exchange, investment advisor, or portfolio manager. All activities conducted in a simulated environment.",
    company_status: "Active",
    verification_status: "Partially verified",
    featured: true,
    has_conflict: true,
    conflict_notes:
      "/about cites incorporation as 'Bharath Funded Trader Edutech Services Pvt. Ltd.' in Feb 2024 (no CIN/GSTIN published), while /contact-us lists Merchant Legal entity name as 'Bharath Funded Trader'. Founding story text is also nearly identical to PropFunded (propfunded.in).",
    contacts: [
      {
        contact_type: "email",
        contact_value: "bharathfundedtradersupport@gmail.com",
        label: "Support Email",
        source_url: "https://bharathfundedtrader.com/contact-us",
      },
      {
        contact_type: "email",
        contact_value: "adsbft1@gmail.com",
        label: "Merchant Contact Email",
        source_url: "https://bharathfundedtrader.com/contact-us",
      },
      {
        contact_type: "phone",
        contact_value: "+91 8367045119",
        label: "WhatsApp Support",
        source_url: "https://bharathfundedtrader.com/contact-us",
      },
      {
        contact_type: "phone",
        contact_value: "9499979997",
        label: "Merchant Telephone",
        source_url: "https://bharathfundedtrader.com/contact-us",
      },
      {
        contact_type: "telegram",
        contact_value: "https://t.me/Bharathfundedtrader",
        label: "Telegram",
        source_url: "https://bharathfundedtrader.com/contact-us",
      },
    ],
    sources: [
      {
        source_type: "Official pricing page",
        source_url: "https://bharathfundedtrader.com/pricing",
        source_title: "Prop Firm Challenge Fees in INR | Bharath Funded Trader",
        content_summary:
          "Full INR pricing table for Instant, 1-Step, and 2-Step plans, plus WELCOME10 10% discount.",
        source_snapshot: { checked_at: "2026-12-28", updated_label: "27 December 2026" },
      },
      {
        source_type: "Official programme rules",
        source_url: "https://bharathfundedtrader.com/challenges",
        source_title: "Prop Firm Challenges | Bharath Funded Trader",
        content_summary: "Detailed rules for Instant, 1-Step, and 2-Step challenges.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official website",
        source_url: "https://bharathfundedtrader.com/about",
        source_title: "About Bharath Funded Trader",
        content_summary: "Company timeline, Mumbai office, and legal entity claim.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
    ],
    metrics: [],
    verifications: [
      {
        verification_type: "Legal entity check",
        status: "Conflict flagged",
        summary: "CIN and GSTIN not published on website; entity name varies between /about and /contact-us.",
        discrepancy_details:
          "/about states Bharath Funded Trader Edutech Services Pvt. Ltd.; /contact-us states Merchant Legal entity name: Bharath Funded Trader. Shares near-identical founding narrative with PropFunded.",
        evidence_url: "https://bharathfundedtrader.com/contact-us",
      },
    ],
    programmes: [
      {
        programme_slug: "instant",
        programme_name: "Instant Funding",
        programme_type: "Instant",
        description: "No evaluation. Account is live in simulated mode from day one.",
        evaluation_type: "Instant Simulated Account",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Every 14 days",
        payout_method: "INR Bank Transfer (after KYC)",
        refundable_fee: false,
        source_url: "https://bharathfundedtrader.com/pricing",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX", "INDIAN_STOCKS", "STOCK_OPTIONS"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Funded Simulated Stage",
            profit_target: 5,
            profit_target_type: "percent",
            max_daily_drawdown: 3,
            max_total_drawdown: 6,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: "Max 1-day profit 30% of target",
            notes: "Unlimited evaluation period.",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 6000, fee_currency: "INR", fee_includes_gst: null, original_fee: 6000, discounted_fee: 5400, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 200000, account_currency: "INR", fee_amount: 10000, fee_currency: "INR", fee_includes_gst: null, original_fee: 10000, discounted_fee: 9000, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 500000, account_currency: "INR", fee_amount: 17999, fee_currency: "INR", fee_includes_gst: null, original_fee: 17999, discounted_fee: 16199, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 29000, fee_currency: "INR", fee_includes_gst: null, original_fee: 29000, discounted_fee: 26100, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 2500000, account_currency: "INR", fee_amount: 50000, fee_currency: "INR", fee_includes_gst: null, original_fee: 50000, discounted_fee: 45000, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 5000000, account_currency: "INR", fee_amount: 95000, fee_currency: "INR", fee_includes_gst: null, original_fee: 95000, discounted_fee: null, source_url: "https://bharathfundedtrader.com/pricing" },
        ],
        rules: {
          daily_drawdown_percent: 3,
          maximum_drawdown_percent: 6,
          drawdown_method: "Static",
          profit_target_percent: 5,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: true,
          overnight_trading_allowed: false,
          weekend_trading_allowed: false,
          algo_trading_allowed: false,
          copy_trading_allowed: false,
          ea_trading_allowed: false,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80%",
          refund_policy: null,
          additional_rules: "Intraday only; positions must close by 3:15 PM IST.",
          source_url: "https://bharathfundedtrader.com/pricing",
        },
      },
      {
        programme_slug: "1-step",
        programme_name: "1-Step Challenge",
        programme_type: "1-Step",
        description: "Single-phase 10% target evaluation with 80% reward share.",
        evaluation_type: "1-Step Simulated Evaluation",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Every 14 days",
        payout_method: "INR Bank Transfer (after KYC)",
        refundable_fee: null,
        source_url: "https://bharathfundedtrader.com/pricing",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX", "INDIAN_STOCKS", "STOCK_OPTIONS"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Phase 1 Evaluation",
            profit_target: 10,
            profit_target_type: "percent",
            max_daily_drawdown: 4,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: "Unlimited time limit.",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 4600, fee_currency: "INR", fee_includes_gst: null, original_fee: 4600, discounted_fee: 4140, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 200000, account_currency: "INR", fee_amount: 7600, fee_currency: "INR", fee_includes_gst: null, original_fee: 7600, discounted_fee: 6840, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 500000, account_currency: "INR", fee_amount: 12600, fee_currency: "INR", fee_includes_gst: null, original_fee: 12600, discounted_fee: 11340, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 19600, fee_currency: "INR", fee_includes_gst: null, original_fee: 19600, discounted_fee: 17640, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 2500000, account_currency: "INR", fee_amount: 35000, fee_currency: "INR", fee_includes_gst: null, original_fee: 35000, discounted_fee: 31500, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 5000000, account_currency: "INR", fee_amount: 64999, fee_currency: "INR", fee_includes_gst: null, original_fee: 64999, discounted_fee: null, source_url: "https://bharathfundedtrader.com/pricing" },
        ],
        rules: {
          daily_drawdown_percent: 4,
          maximum_drawdown_percent: 10,
          drawdown_method: "Static",
          profit_target_percent: 10,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: true,
          overnight_trading_allowed: false,
          weekend_trading_allowed: false,
          algo_trading_allowed: false,
          copy_trading_allowed: false,
          ea_trading_allowed: false,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80%",
          refund_policy: null,
          additional_rules: "Intraday only; square-off by 3:15 PM IST.",
          source_url: "https://bharathfundedtrader.com/pricing",
        },
      },
      {
        programme_slug: "2-step",
        programme_name: "2-Step Challenge",
        programme_type: "2-Step",
        description: "Two-phase simulated evaluation (8% then 5%) with up to ₹1 Crore account size.",
        evaluation_type: "2-Step Simulated Evaluation",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Every 14 days",
        payout_method: "INR Bank Transfer (after KYC)",
        refundable_fee: null,
        source_url: "https://bharathfundedtrader.com/pricing",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX", "INDIAN_STOCKS", "STOCK_OPTIONS"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Phase 1",
            profit_target: 8,
            profit_target_type: "percent",
            max_daily_drawdown: 4,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: null,
          },
          {
            phase_number: 2,
            phase_name: "Phase 2",
            profit_target: 5,
            profit_target_type: "percent",
            max_daily_drawdown: 4,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: null,
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 3000, fee_currency: "INR", fee_includes_gst: null, original_fee: 3000, discounted_fee: 2700, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 200000, account_currency: "INR", fee_amount: 5000, fee_currency: "INR", fee_includes_gst: null, original_fee: 5000, discounted_fee: 4500, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 500000, account_currency: "INR", fee_amount: 8000, fee_currency: "INR", fee_includes_gst: null, original_fee: 8000, discounted_fee: 7200, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 13000, fee_currency: "INR", fee_includes_gst: null, original_fee: 13000, discounted_fee: 11700, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 2500000, account_currency: "INR", fee_amount: 22000, fee_currency: "INR", fee_includes_gst: null, original_fee: 22000, discounted_fee: 19800, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 5000000, account_currency: "INR", fee_amount: 35999, fee_currency: "INR", fee_includes_gst: null, original_fee: 35999, discounted_fee: 32399, source_url: "https://bharathfundedtrader.com/pricing" },
          { account_size: 10000000, account_currency: "INR", fee_amount: 69999, fee_currency: "INR", fee_includes_gst: null, original_fee: 69999, discounted_fee: null, source_url: "https://bharathfundedtrader.com/pricing" },
        ],
        rules: {
          daily_drawdown_percent: 4,
          maximum_drawdown_percent: 10,
          drawdown_method: "Static",
          profit_target_percent: 8,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: true,
          overnight_trading_allowed: false,
          weekend_trading_allowed: false,
          algo_trading_allowed: false,
          copy_trading_allowed: false,
          ea_trading_allowed: false,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80%",
          refund_policy: null,
          additional_rules: "Intraday only; square-off by 3:15 PM IST.",
          source_url: "https://bharathfundedtrader.com/pricing",
        },
      },
    ],
    coupons: [
      {
        programme_slug: null,
        coupon_code: "WELCOME10",
        discount_type: "percent",
        discount_value: 10,
        description: "Get 10% OFF on all Challenges.",
        expiry_date: null,
        terms: "Confirmed on official header banner and pricing page.",
        official_source_url: "https://bharathfundedtrader.com/pricing",
        status: "Active",
      },
    ],
  },
  {
    slug: "indifunded",
    name: "IndiFunded",
    brand_name: "IndiFunded",
    legal_entity_name: "BRVS Education Pvt Ltd",
    company_description:
      "Indian stock market prop trading platform operated by BRVS Education Pvt Ltd in Surat, offering Classic Challenges (points-based), Instant Funding, and 1-Step Challenge.",
    official_website: "https://www.indifunded.com/",
    logo_url: "/logos/indifunded.png",
    country: "India",
    state: "Gujarat",
    city: "Surat",
    registered_address: "Unique Square, Causeway, Katargam, Surat, Gujarat, India",
    cin: null,
    gstin: null,
    founded_year: null,
    incorporation_date: null,
    operating_since: null,
    business_model: "Funded trader programme",
    trading_environment: "Hybrid",
    regulatory_status:
      "Not SEBI-registered; states it trades its own capital and provides simulated/funded accounts under profit-share agreements.",
    company_status: "Active",
    verification_status: "Information sourced",
    featured: true,
    has_conflict: false,
    conflict_notes:
      "Claims 'real funded trading account, not a virtual trading account' after passing Track 01 Classic (Zerodha, Dhan & Angel One), while footer states 'simulated/funded accounts'. CIN and GSTIN numbers are not printed directly on /about.",
    contacts: [
      {
        contact_type: "email",
        contact_value: "support@indifunded.com",
        label: "Support Email",
        source_url: "https://www.indifunded.com/about",
      },
      {
        contact_type: "phone",
        contact_value: "+91 78019 20564",
        label: "Support Phone",
        source_url: "https://www.indifunded.com/about",
      },
      {
        contact_type: "instagram",
        contact_value: "https://www.instagram.com/indifunded",
        label: "Instagram",
        source_url: "https://www.indifunded.com/about",
      },
    ],
    sources: [
      {
        source_type: "Official pricing page",
        source_url: "https://www.indifunded.com/challenges",
        source_title: "Trading Challenges & Instant Funding | IndiFunded",
        content_summary:
          "Published Track 01 Classic (points-based), Track 02 Instant Funding, and 1-Step Challenge pricing and rules.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official programme rules",
        source_url: "https://www.indifunded.com/rules",
        source_title: "Rules & Policies | IndiFunded",
        content_summary: "General rules, point calculation, 70% vs 80-90% splits.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official website",
        source_url: "https://www.indifunded.com/about",
        source_title: "About IndiFunded | BRVS Education Pvt Ltd",
        content_summary: "Surat HQ, BRVS Education Pvt Ltd operator details, MCA/GST links.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
    ],
    metrics: [
      {
        metric_name: "total_payout_amount",
        metric_value: "4289700",
        metric_unit: "INR",
        attribution: "Company reported",
        verification_status: "Information sourced",
        source_url: "https://www.indifunded.com/payouts",
      },
      {
        metric_name: "total_payouts",
        metric_value: "20 (this week)",
        metric_unit: "approved payouts",
        attribution: "Company reported",
        verification_status: "Information sourced",
        source_url: "https://www.indifunded.com/payouts",
      },
    ],
    verifications: [
      {
        verification_type: "Legal entity check",
        status: "Information sourced",
        summary: "Operated by BRVS Education Pvt Ltd (Surat, Gujarat); CIN/GSTIN numbers not printed on /about.",
        discrepancy_details:
          "Claims real funded account via Zerodha/Dhan/Angel One after Track 01 Classic, while footer says simulated/funded accounts.",
        evidence_url: "https://www.indifunded.com/about",
      },
    ],
    programmes: [
      {
        programme_slug: "classic-challenges",
        programme_name: "Track 01 Classic Challenges",
        programme_type: "Classic",
        description:
          "Points-based NIFTY & BANKNIFTY intraday options evaluation (Starter ₹1L to Master ₹7L) with 70% profit split.",
        evaluation_type: "Points-Based Evaluation",
        account_currency: "INR",
        profit_share_min: 70,
        profit_share_max: 70,
        payout_frequency: "Within 24 hours of approval",
        payout_method: "UPI, IMPS & NEFT",
        refundable_fee: null,
        source_url: "https://www.indifunded.com/challenges",
        instruments: ["NIFTY", "BANKNIFTY"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Points Target Challenge (550–1000 pts by tier)",
            profit_target: 550,
            profit_target_type: "points",
            max_daily_drawdown: null,
            max_total_drawdown: 20,
            drawdown_type: "Static",
            min_trading_days: 8,
            max_trading_days: 15,
            time_limit_days: 15,
            consistency_rule: null,
            notes: "Target scales by tier: Starter 550 pts (10d), Standard 650 pts (12d), Pro 750 pts (12d), Elite 900 pts (15d), Master 1000 pts (15d).",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 4999, fee_currency: "INR", fee_includes_gst: null, original_fee: 4999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 200000, account_currency: "INR", fee_amount: 7999, fee_currency: "INR", fee_includes_gst: null, original_fee: 7999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 300000, account_currency: "INR", fee_amount: 14999, fee_currency: "INR", fee_includes_gst: null, original_fee: 18999, discounted_fee: 14999, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 500000, account_currency: "INR", fee_amount: 14999, fee_currency: "INR", fee_includes_gst: null, original_fee: 14999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 700000, account_currency: "INR", fee_amount: 19999, fee_currency: "INR", fee_includes_gst: null, original_fee: 19999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
        ],
        rules: {
          daily_drawdown_percent: null,
          maximum_drawdown_percent: 20,
          drawdown_method: "Static",
          profit_target_percent: null,
          minimum_trading_days: 8,
          maximum_trading_days: 15,
          news_trading_allowed: null,
          overnight_trading_allowed: false,
          weekend_trading_allowed: false,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: null,
          payout_processing_days: 1,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "70% Trader / 30% Company",
          refund_policy: null,
          additional_rules: "Points calculated on option premium difference. All segments unlocked once funded.",
          source_url: "https://www.indifunded.com/rules",
        },
      },
      {
        programme_slug: "instant-funding",
        programme_name: "Track 02 Instant Funding",
        programme_type: "Instant",
        description:
          "Immediate funded account with 5% trailing drawdown (Intraday or EOD) and 80%–90% profit split.",
        evaluation_type: "Instant Funding",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 90,
        payout_frequency: "Bi-weekly (80%) or Monthly (90%)",
        payout_method: "UPI, IMPS & NEFT",
        refundable_fee: null,
        source_url: "https://www.indifunded.com/challenges",
        instruments: ["NIFTY", "BANKNIFTY"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Instant Funded Stage",
            profit_target: null,
            profit_target_type: "none",
            max_daily_drawdown: 3,
            max_total_drawdown: 5,
            drawdown_type: "Trailing",
            min_trading_days: null,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: "First 3% profit buffer reserved",
            notes: "Intraday trailing or EOD trailing option.",
          },
        ],
        offers: [
          { account_size: 50000, account_currency: "INR", fee_amount: 2499, fee_currency: "INR", fee_includes_gst: null, original_fee: 2499, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 100000, account_currency: "INR", fee_amount: 4499, fee_currency: "INR", fee_includes_gst: null, original_fee: 4499, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 200000, account_currency: "INR", fee_amount: 8499, fee_currency: "INR", fee_includes_gst: null, original_fee: 8499, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 300000, account_currency: "INR", fee_amount: 12499, fee_currency: "INR", fee_includes_gst: null, original_fee: 12499, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 500000, account_currency: "INR", fee_amount: 19999, fee_currency: "INR", fee_includes_gst: null, original_fee: 19999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 36999, fee_currency: "INR", fee_includes_gst: null, original_fee: 36999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
        ],
        rules: {
          daily_drawdown_percent: 3,
          maximum_drawdown_percent: 5,
          drawdown_method: "Trailing (Intraday or EOD)",
          profit_target_percent: null,
          minimum_trading_days: null,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: 1,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80% Bi-weekly / 90% Monthly",
          refund_policy: null,
          additional_rules: "First 3% profit buffer reserved.",
          source_url: "https://www.indifunded.com/challenges",
        },
      },
      {
        programme_slug: "1-step-challenge",
        programme_name: "Track 02 1-Step Challenge",
        programme_type: "1-Step",
        description: "10% target, 3% daily loss, 6% max overall loss, no maximum time limit.",
        evaluation_type: "1-Step Evaluation",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Bi-weekly / Monthly",
        payout_method: "UPI, IMPS & NEFT",
        refundable_fee: null,
        source_url: "https://www.indifunded.com/challenges",
        instruments: ["NIFTY", "BANKNIFTY"],
        phases: [
          {
            phase_number: 1,
            phase_name: "1-Step Evaluation",
            profit_target: 10,
            profit_target_type: "percent",
            max_daily_drawdown: 3,
            max_total_drawdown: 6,
            drawdown_type: "Static",
            min_trading_days: 3,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: "No maximum time limit; auto-funded upon pass.",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 2999, fee_currency: "INR", fee_includes_gst: null, original_fee: 2999, discounted_fee: null, source_url: "https://www.indifunded.com/challenges" },
        ],
        rules: {
          daily_drawdown_percent: 3,
          maximum_drawdown_percent: 6,
          drawdown_method: "Static",
          profit_target_percent: 10,
          minimum_trading_days: 3,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: 1,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80%",
          refund_policy: null,
          additional_rules: null,
          source_url: "https://www.indifunded.com/challenges",
        },
      },
    ],
    coupons: [],
  },
  {
    slug: "propfunded",
    name: "PropFunded",
    brand_name: "PropFunded",
    legal_entity_name: "PropFunded Edutech Services",
    company_description:
      "Mumbai-based simulated assessment platform for Indian intraday index participants (NIFTY, BANKNIFTY, SENSEX) with INR fees and payouts.",
    official_website: "https://propfunded.in/",
    logo_url: "/logos/propfunded.png",
    country: "India",
    state: "Maharashtra",
    city: "Mumbai",
    registered_address: null,
    cin: null,
    gstin: null,
    founded_year: 2023,
    incorporation_date: null,
    operating_since: null,
    business_model: "Simulated trading evaluation",
    trading_environment: "Simulated",
    regulatory_status:
      "Not a stock broker, exchange, investment advisor or portfolio manager. All activity takes place in a simulated environment.",
    company_status: "Active",
    verification_status: "Information sourced",
    featured: false,
    has_conflict: true,
    conflict_notes:
      "Shares near-identical founding story text on /about with Bharath Funded Trader (bharathfundedtrader.com). CIN and GSTIN not published on website.",
    contacts: [
      {
        contact_type: "phone",
        contact_value: "+91 8744902970",
        label: "Phone & WhatsApp",
        source_url: "https://propfunded.in/contact-us",
      },
      {
        contact_type: "telegram",
        contact_value: "https://t.me/propfunded",
        label: "Telegram",
        source_url: "https://propfunded.in/",
      },
      {
        contact_type: "instagram",
        contact_value: "https://www.instagram.com/propfundedindian",
        label: "Instagram",
        source_url: "https://propfunded.in/",
      },
      {
        contact_type: "youtube",
        contact_value: "https://youtube.com/@propfunded",
        label: "YouTube",
        source_url: "https://propfunded.in/",
      },
    ],
    sources: [
      {
        source_type: "Official pricing page",
        source_url: "https://propfunded.in/pricing",
        source_title: "Prop Firm Fees in India | PropFunded",
        content_summary: "2-Step INR pricing (1L ₹2,900 to 25L ₹33,000 incl. GST) and 14-day payout cycle.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official programme rules",
        source_url: "https://propfunded.in/challenges",
        source_title: "Compare 1-Step, 2-Step and Instant Funding | PropFunded",
        content_summary: "Published targets, daily/max drawdown, max one-day profit rules, and active days.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official terms",
        source_url: "https://propfunded.in/terms",
        source_title: "Terms & Conditions | PropFunded",
        content_summary: "Website terms of service.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
    ],
    metrics: [],
    verifications: [
      {
        verification_type: "Legal entity check",
        status: "Conflict flagged",
        summary: "About page names 'PropFunded Edutech Services' in Mumbai without CIN/GSTIN.",
        discrepancy_details:
          "Founding story on /about closely mirrors Bharath Funded Trader. Relationship between the two brands requires manual verification.",
        evidence_url: "https://propfunded.in/about",
      },
    ],
    programmes: [
      {
        programme_slug: "2-step",
        programme_name: "2-Step Assessment",
        programme_type: "2-Step",
        description: "Qualifier (8%) and Validator (5%) simulated assessment with 4% daily and 10% max loss.",
        evaluation_type: "2-Step Simulated Assessment",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Every 14 days",
        payout_method: "INR Bank Transfer",
        refundable_fee: null,
        source_url: "https://propfunded.in/pricing",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Phase 1 — Qualifier",
            profit_target: 8,
            profit_target_type: "percent",
            max_daily_drawdown: 4,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: 60,
            consistency_rule: "Max one-day profit 40% of target",
            notes: null,
          },
          {
            phase_number: 2,
            phase_name: "Phase 2 — Validator",
            profit_target: 5,
            profit_target_type: "percent",
            max_daily_drawdown: 4,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: 60,
            consistency_rule: "Max one-day profit 40% of target",
            notes: null,
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 2900, fee_currency: "INR", fee_includes_gst: true, original_fee: 2900, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
          { account_size: 200000, account_currency: "INR", fee_amount: 4700, fee_currency: "INR", fee_includes_gst: true, original_fee: 4700, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
          { account_size: 500000, account_currency: "INR", fee_amount: 7500, fee_currency: "INR", fee_includes_gst: true, original_fee: 7500, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 12600, fee_currency: "INR", fee_includes_gst: true, original_fee: 12600, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
          { account_size: 2000000, account_currency: "INR", fee_amount: 18000, fee_currency: "INR", fee_includes_gst: true, original_fee: 18000, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
          { account_size: 2500000, account_currency: "INR", fee_amount: 33000, fee_currency: "INR", fee_includes_gst: true, original_fee: 33000, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
        ],
        rules: {
          daily_drawdown_percent: 4,
          maximum_drawdown_percent: 10,
          drawdown_method: "Peak-based Max Drawdown; Daily resets at 9:15 AM IST",
          profit_target_percent: 8,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: true,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "Up to 80%",
          refund_policy: null,
          additional_rules: "Max one-day profit 40% of target.",
          source_url: "https://propfunded.in/challenges",
        },
      },
      {
        programme_slug: "1-step",
        programme_name: "1-Step Assessment",
        programme_type: "1-Step",
        description: "Single phase 10% target with 4% daily and 8% max loss.",
        evaluation_type: "1-Step Simulated Assessment",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Every 14 days",
        payout_method: "INR Bank Transfer",
        refundable_fee: null,
        source_url: "https://propfunded.in/challenges",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Single Phase",
            profit_target: 10,
            profit_target_type: "percent",
            max_daily_drawdown: 4,
            max_total_drawdown: 8,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: "Max one-day profit 40% of target",
            notes: "News-based participation allowed.",
          },
        ],
        offers: [],
        rules: {
          daily_drawdown_percent: 4,
          maximum_drawdown_percent: 8,
          drawdown_method: "Peak-based Max Drawdown",
          profit_target_percent: 10,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: true,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "Up to 80%",
          refund_policy: null,
          additional_rules: "Tier-by-tier fees rendered client-side on /pricing.",
          source_url: "https://propfunded.in/challenges",
        },
      },
      {
        programme_slug: "instant",
        programme_name: "Instant Funding",
        programme_type: "Instant",
        description: "No evaluation; funded from day one with 5% target, 3% daily, 6% max loss.",
        evaluation_type: "Instant Simulated Account",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 80,
        payout_frequency: "Every 14 days",
        payout_method: "INR Bank Transfer",
        refundable_fee: null,
        source_url: "https://propfunded.in/challenges",
        instruments: ["NIFTY", "BANKNIFTY", "SENSEX"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Funded Stage",
            profit_target: 5,
            profit_target_type: "percent",
            max_daily_drawdown: 3,
            max_total_drawdown: 6,
            drawdown_type: "Static",
            min_trading_days: 5,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: "Best day <= 30% of total profits (Instant)",
            notes: "News-based participation restricted on Instant accounts.",
          },
        ],
        offers: [
          { account_size: 2500000, account_currency: "INR", fee_amount: 65000, fee_currency: "INR", fee_includes_gst: true, original_fee: 65000, discounted_fee: null, source_url: "https://propfunded.in/pricing" },
        ],
        rules: {
          daily_drawdown_percent: 3,
          maximum_drawdown_percent: 6,
          drawdown_method: "Peak-based Max Drawdown",
          profit_target_percent: 5,
          minimum_trading_days: 5,
          maximum_trading_days: null,
          news_trading_allowed: false,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "Up to 80%",
          refund_policy: null,
          additional_rules: "Consistency rule: best day <= 30% of total profits.",
          source_url: "https://propfunded.in/challenges",
        },
      },
    ],
    coupons: [],
  },
  {
    slug: "indiefunded",
    name: "IndieFunded",
    brand_name: "IndieFunded",
    legal_entity_name: "IndieFunded Private Limited",
    company_description:
      "Indian NSE index options prop firm operated by IndieFunded Private Limited (Rajasthan). Offers 2-Step, 1-Step, and Instant Funding with INR fees (incl. 18% GST) and UPI/bank payouts.",
    official_website: "https://www.indiefunded.in/",
    logo_url: "/logos/indiefunded.svg",
    country: "India",
    state: "Rajasthan",
    city: null,
    registered_address: "Rajasthan, India",
    cin: "U85499RJ2026PTC117436",
    gstin: "08AAJCI0982R1ZR",
    founded_year: 2026,
    incorporation_date: "2026-08-01",
    operating_since: null,
    business_model: "Simulated trading evaluation",
    trading_environment: "Simulated",
    regulatory_status:
      "Not a stockbroker, not registered with SEBI, and does not give investment advice. Funded accounts hold simulated capital.",
    company_status: "Active",
    verification_status: "Partially verified",
    featured: true,
    has_conflict: false,
    conflict_notes: null,
    contacts: [
      {
        contact_type: "email",
        contact_value: "support@indiefunded.in",
        label: "Support Email",
        source_url: "https://www.indiefunded.in/",
      },
    ],
    sources: [
      {
        source_type: "Official pricing page",
        source_url: "https://www.indiefunded.in/pricing",
        source_title: "Prop Firm Challenge Prices in INR | IndieFunded",
        content_summary: "2-Step full price table (incl. 18% GST), option-selling add-on, refund policy, and INDIE10.",
        source_snapshot: { checked_at: "2026-12-28", cin: "U85499RJ2026PTC117436", gstin: "08AAJCI0982R1ZR" },
      },
      {
        source_type: "Official programme rules",
        source_url: "https://www.indiefunded.in/accounts",
        source_title: "Funded Accounts — Instant, 1-Step & 2-Step | IndieFunded",
        content_summary: "Comparison of 2-Step, 1-Step, and Instant (Intraday vs EOD trailing).",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official payout page",
        source_url: "https://www.indiefunded.in/payouts",
        source_title: "Payouts | IndieFunded",
        content_summary: "80% bi-weekly / 90% monthly split, minimum 3 trading days per cycle, KYC requirements.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
      {
        source_type: "Official website",
        source_url: "https://www.indiefunded.in/about",
        source_title: "About IndieFunded Private Limited",
        content_summary: "Incorporation in Rajasthan (Aug 2026), business model transparency, and fee-back on 3rd payout.",
        source_snapshot: { checked_at: "2026-12-28" },
      },
    ],
    metrics: [],
    verifications: [
      {
        verification_type: "Legal entity check",
        status: "Partially verified",
        summary:
          "Publishes CIN U85499RJ2026PTC117436 and GSTIN 08AAJCI0982R1ZR for IndieFunded Private Limited with links to MCA and GST portals.",
        discrepancy_details: null,
        evidence_url: "https://www.indiefunded.in/about",
      },
    ],
    programmes: [
      {
        programme_slug: "2-step",
        programme_name: "2-Step Challenge",
        programme_type: "2-Step",
        description: "Two phases (8% then 5%) with 5% daily loss, 10% max overall loss, and lowest entry fee from ₹999.",
        evaluation_type: "2-Step Simulated Evaluation",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 90,
        payout_frequency: "Bi-weekly (80%) or Monthly (90%)",
        payout_method: "UPI or Bank Transfer (INR)",
        refundable_fee: true,
        source_url: "https://www.indiefunded.in/pricing",
        instruments: ["NIFTY", "BANKNIFTY", "FINNIFTY"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Phase 1",
            profit_target: 8,
            profit_target_type: "percent",
            max_daily_drawdown: 5,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: null,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: null,
          },
          {
            phase_number: 2,
            phase_name: "Phase 2",
            profit_target: 5,
            profit_target_type: "percent",
            max_daily_drawdown: 5,
            max_total_drawdown: 10,
            drawdown_type: "Static",
            min_trading_days: null,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: null,
          },
        ],
        offers: [
          { account_size: 50000, account_currency: "INR", fee_amount: 999, fee_currency: "INR", fee_includes_gst: true, original_fee: 999, discounted_fee: null, source_url: "https://www.indiefunded.in/pricing" },
          { account_size: 100000, account_currency: "INR", fee_amount: 2499, fee_currency: "INR", fee_includes_gst: true, original_fee: 2499, discounted_fee: 2249, source_url: "https://www.indiefunded.in/pricing" },
          { account_size: 200000, account_currency: "INR", fee_amount: 3699, fee_currency: "INR", fee_includes_gst: true, original_fee: 3699, discounted_fee: 3329, source_url: "https://www.indiefunded.in/pricing" },
          { account_size: 300000, account_currency: "INR", fee_amount: 4999, fee_currency: "INR", fee_includes_gst: true, original_fee: 4999, discounted_fee: 4499, source_url: "https://www.indiefunded.in/pricing" },
          { account_size: 500000, account_currency: "INR", fee_amount: 6999, fee_currency: "INR", fee_includes_gst: true, original_fee: 6999, discounted_fee: 6299, source_url: "https://www.indiefunded.in/pricing" },
          { account_size: 1000000, account_currency: "INR", fee_amount: 11999, fee_currency: "INR", fee_includes_gst: true, original_fee: 11999, discounted_fee: 10799, source_url: "https://www.indiefunded.in/pricing" },
        ],
        rules: {
          daily_drawdown_percent: 5,
          maximum_drawdown_percent: 10,
          drawdown_method: "Static",
          profit_target_percent: 8,
          minimum_trading_days: 3,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80% Bi-weekly / 90% Monthly",
          refund_policy: "Full refund within 7 days if no trade placed; fee refunded with 3rd payout.",
          additional_rules: "All prices include 18% GST. Option selling add-on available separately.",
          source_url: "https://www.indiefunded.in/pricing",
        },
      },
      {
        programme_slug: "1-step",
        programme_name: "1-Step Challenge",
        programme_type: "1-Step",
        description: "One phase 10% profit target with 3% daily loss and 6% max overall loss.",
        evaluation_type: "1-Step Simulated Evaluation",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 90,
        payout_frequency: "Bi-weekly (80%) or Monthly (90%)",
        payout_method: "UPI or Bank Transfer (INR)",
        refundable_fee: true,
        source_url: "https://www.indiefunded.in/accounts",
        instruments: ["NIFTY", "BANKNIFTY", "FINNIFTY"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Single Phase",
            profit_target: 10,
            profit_target_type: "percent",
            max_daily_drawdown: 3,
            max_total_drawdown: 6,
            drawdown_type: "Static",
            min_trading_days: 3,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: null,
            notes: null,
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 2999, fee_currency: "INR", fee_includes_gst: true, original_fee: 2999, discounted_fee: null, source_url: "https://www.indiefunded.in/accounts" },
        ],
        rules: {
          daily_drawdown_percent: 3,
          maximum_drawdown_percent: 6,
          drawdown_method: "Static",
          profit_target_percent: 10,
          minimum_trading_days: 3,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80% Bi-weekly / 90% Monthly",
          refund_policy: "Full refund within 7 days if no trade placed; fee refunded with 3rd payout.",
          additional_rules: "Higher tiers (2L-10L) available on site; only 1L starting price confirmed in static HTML.",
          source_url: "https://www.indiefunded.in/accounts",
        },
      },
      {
        programme_slug: "instant",
        programme_name: "Instant Funding",
        programme_type: "Instant",
        description: "No challenge; trade funded from day one with Intraday Trailing (from ₹2,999) or EOD Trailing (from ₹3,599).",
        evaluation_type: "Instant Simulated Account",
        account_currency: "INR",
        profit_share_min: 80,
        profit_share_max: 90,
        payout_frequency: "Bi-weekly (80%) or Monthly (90%)",
        payout_method: "UPI or Bank Transfer (INR)",
        refundable_fee: true,
        source_url: "https://www.indiefunded.in/accounts",
        instruments: ["NIFTY", "BANKNIFTY", "FINNIFTY"],
        phases: [
          {
            phase_number: 1,
            phase_name: "Instant Funded Stage",
            profit_target: null,
            profit_target_type: "none",
            max_daily_drawdown: null,
            max_total_drawdown: null,
            drawdown_type: "Trailing",
            min_trading_days: 3,
            max_trading_days: null,
            time_limit_days: null,
            consistency_rule: "Consistency checks apply on Instant",
            notes: "Intraday trailing from ₹2,999; EOD trailing from ₹3,599.",
          },
        ],
        offers: [
          { account_size: 100000, account_currency: "INR", fee_amount: 2999, fee_currency: "INR", fee_includes_gst: true, original_fee: 2999, discounted_fee: null, source_url: "https://www.indiefunded.in/accounts" },
        ],
        rules: {
          daily_drawdown_percent: null,
          maximum_drawdown_percent: null,
          drawdown_method: "Intraday Trailing or EOD Trailing",
          profit_target_percent: null,
          minimum_trading_days: 3,
          maximum_trading_days: null,
          news_trading_allowed: null,
          overnight_trading_allowed: null,
          weekend_trading_allowed: null,
          algo_trading_allowed: null,
          copy_trading_allowed: null,
          ea_trading_allowed: null,
          hedging_allowed: null,
          stop_loss_required: null,
          maximum_open_positions: null,
          payout_cycle_days: 14,
          payout_processing_days: null,
          minimum_payout: null,
          payout_currency: "INR",
          profit_split: "80% Bi-weekly / 90% Monthly",
          refund_policy: "Full refund within 7 days if no trade placed; fee refunded with 3rd payout.",
          additional_rules: null,
          source_url: "https://www.indiefunded.in/accounts",
        },
      },
    ],
    coupons: [
      {
        programme_slug: null,
        coupon_code: "INDIE10",
        discount_type: "percent",
        discount_value: 10,
        description: "10% off a challenge, once per trader (excludes ₹50K launch price).",
        expiry_date: null,
        terms: "Once per trader.",
        official_source_url: "https://www.indiefunded.in/pricing",
        status: "Active",
      },
    ],
  },
];
