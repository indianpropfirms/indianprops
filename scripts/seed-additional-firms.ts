import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { Pool, type PoolClient } from "pg";

type DbTokenOutput = {
  host: string;
  port: number;
  user: string;
  password?: string;
  token?: string;
  database: string;
};

function getCloudPool(envName: string): Pool {
  const awsBin =
    "C:\\Users\\Admin\\AppData\\Local\\Programs\\Amazon\\AWSCLIV2\\aws.exe";
  const raw = execSync(
    `"${awsBin}" amplifygen3 db token --env ${envName} --output json`,
    { encoding: "utf8" }
  );
  const parsed = JSON.parse(raw) as DbTokenOutput;
  const password = parsed.token ?? parsed.password;
  if (!password) {
    throw new Error("No token/password returned by aws amplifygen3 db token.");
  }
  return new Pool({
    host: parsed.host,
    port: parsed.port,
    user: parsed.user,
    password,
    database: parsed.database,
    ssl: { rejectUnauthorized: true },
  });
}

const COMPANY_SOURCE_URL = {
  dhanfunded: {
    website: "https://dhanfunded.com/",
    pricing: "https://dhanfunded.com/pricing",
    about: "https://dhanfunded.com/about",
  },
  fundedwealth: {
    website: "https://fundedwealth.com/",
    plans: "https://fundedwealth.com/plans",
    about: "https://fundedwealth.com/about",
  },
  myfundeddesk: {
    website: "https://myfundeddesk.com/",
    challenges: "https://myfundeddesk.com/challenges",
    about: "https://myfundeddesk.com/about",
  },
} as const;

async function main() {
  const envName = process.argv[2] ?? "production";
  const caBundle = "C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt";
  if (!process.env.SSL_CERT_FILE && existsSync(caBundle)) {
    process.env.SSL_CERT_FILE = caBundle;
  }

  const pool = getCloudPool(envName);
  const client = await pool.connect();

  let companiesCount = 0;
  let programmesCount = 0;
  let offersCount = 0;
  let phasesCount = 0;
  let sourcesCount = 0;
  let contactsCount = 0;

  const logRes = await client.query<{ id: string }>(
    `insert into public.data_import_logs (import_name, status, notes)
     values ($1, 'started', $2) returning id`,
    [`seed-additional-firms (${envName})`, "Upsert of 3 additional Indian prop firms from official websites."]
  );
  const logId = logRes.rows[0].id;

  try {
    await client.query("BEGIN");

    // ============================================================
    // 1. DHANFUNDED (dhanfunded.com)
    // ============================================================
    const dhanId = await upsertCompany(client, {
      slug: "dhanfunded",
      name: "DhanFunded",
      brand_name: "DhanFunded",
      legal_entity_name: null,
      company_description:
        "An Indian prop trading firm for NIFTY, BANKNIFTY and SENSEX traders. Simulated trading evaluations for retail traders in India who trade index options. Pass the published rules and you get a funded account, with your share of its profit paid in rupees.",
      official_website: COMPANY_SOURCE_URL.dhanfunded.website,
      logo_url: "/logos/dhanfunded.png",
      country: "India",
      state: null,
      city: null,
      registered_address: null,
      cin: null,
      gstin: null,
      founded_year: null,
      incorporation_date: null,
      operating_since: null,
      business_model: "Simulated trading evaluation",
      trading_environment: "Simulated",
      regulatory_status:
        "Not a stockbroker, an exchange, an investment adviser or a portfolio manager. It is not registered with SEBI.",
      company_status: "Active",
      verification_status: "Information sourced",
      featured: false,
      has_conflict: false,
      conflict_notes: null,
    });
    companiesCount++;

    // DhanFunded contacts
    await upsertContact(client, dhanId, {
      contact_type: "email",
      contact_value: "support@dhanfunded.com",
      label: "Support Email",
      source_url: COMPANY_SOURCE_URL.dhanfunded.about,
    });
    contactsCount++;
    await upsertContact(client, dhanId, {
      contact_type: "phone",
      contact_value: "+918505953687",
      label: "WhatsApp Support",
      source_url: COMPANY_SOURCE_URL.dhanfunded.about,
    });
    contactsCount++;

    // DhanFunded sources
    await upsertSource(client, dhanId, null, {
      source_type: "Official website",
      source_url: COMPANY_SOURCE_URL.dhanfunded.website,
      source_title: "DhanFunded — Home",
      content_summary: "Simulated trading evaluations for NIFTY, BANKNIFTY and SENSEX options traders in India.",
      verification_status: "Information sourced",
    });
    sourcesCount++;
    await upsertSource(client, dhanId, null, {
      source_type: "Official pricing page",
      source_url: COMPANY_SOURCE_URL.dhanfunded.pricing,
      source_title: "Prop firm challenge fees, paid once — DhanFunded",
      content_summary: "2-Step, 1-Step and Instant Funding fees for account sizes ₹1 Lakh to ₹25 Lakh.",
      verification_status: "Information sourced",
    });
    sourcesCount++;

    // DhanFunded programmes
    // --- Instant Funding ---
    const instantId = await upsertProgramme(client, dhanId, {
      programme_name: "Instant Funding",
      programme_slug: "instant-funding",
      programme_type: "Instant",
      description:
        "Instant funded account with 5% profit target before a payout, 3% daily loss limit and 6% max loss limit. 30-day assessment window.",
      evaluation_type: "Instant Simulated Account",
      account_currency: "INR",
      profit_share_min: 70,
      profit_share_max: 70,
      payout_frequency: "Every 14 days",
      payout_method: "UPI / Bank Transfer (after KYC)",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.dhanfunded.pricing,
    });
    programmesCount++;

    await upsertProgrammeRules(client, instantId, {
      daily_drawdown_percent: 3,
      maximum_drawdown_percent: 6,
      profit_target_percent: 5,
      minimum_trading_days: 5,
      maximum_trading_days: null,
      payout_cycle_days: 14,
      profit_split: "70%",
    });

    await upsertChallengePhases(client, instantId, [
      {
        phase_number: 1,
        phase_name: "Funded Simulated Stage",
        profit_target: 5,
        profit_target_type: "percent",
        max_daily_drawdown: 3,
        max_total_drawdown: 6,
        min_trading_days: 5,
        time_limit_days: 30,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, instantId, [
      { account_size: 100000, fee_amount: 4900 },
      { account_size: 200000, fee_amount: 8900 },
      { account_size: 500000, fee_amount: 16999 },
      { account_size: 1000000, fee_amount: 23000 },
      { account_size: 2000000, fee_amount: 39000 },
    ]);
    offersCount += 5;

    // --- 1-Step Evaluation ---
    const step1Id = await upsertProgramme(client, dhanId, {
      programme_name: "1-Step Evaluation",
      programme_slug: "1-step-evaluation",
      programme_type: "1-Step",
      description:
        "Single-phase 10% profit target evaluation with 4% daily loss limit and 8% max loss limit. 45-day assessment window.",
      evaluation_type: "1-Step Simulated Evaluation",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "Every 14 days",
      payout_method: "UPI / Bank Transfer (after KYC)",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.dhanfunded.pricing,
    });
    programmesCount++;

    await upsertProgrammeRules(client, step1Id, {
      daily_drawdown_percent: 4,
      maximum_drawdown_percent: 8,
      profit_target_percent: 10,
      minimum_trading_days: 5,
      maximum_trading_days: null,
      payout_cycle_days: 14,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, step1Id, [
      {
        phase_number: 1,
        phase_name: "1-Step Evaluation",
        profit_target: 10,
        profit_target_type: "percent",
        max_daily_drawdown: 4,
        max_total_drawdown: 8,
        min_trading_days: 5,
        time_limit_days: 45,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, step1Id, [
      { account_size: 100000, fee_amount: 3800 },
      { account_size: 200000, fee_amount: 5999 },
      { account_size: 500000, fee_amount: 11000 },
      { account_size: 1000000, fee_amount: 16299 },
      { account_size: 2500000, fee_amount: 26000 },
    ]);
    offersCount += 5;

    // --- 2-Step Evaluation ---
    const step2Id = await upsertProgramme(client, dhanId, {
      programme_name: "2-Step Evaluation",
      programme_slug: "2-step-evaluation",
      programme_type: "2-Step",
      description:
        "Two-phase evaluation: Phase 1 8% target, Phase 2 5% target. 4% daily loss limit and 10% max loss limit. 60-day assessment window.",
      evaluation_type: "2-Step Simulated Evaluation",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "Every 14 days",
      payout_method: "UPI / Bank Transfer (after KYC)",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.dhanfunded.pricing,
    });
    programmesCount++;

    await upsertProgrammeRules(client, step2Id, {
      daily_drawdown_percent: 4,
      maximum_drawdown_percent: 10,
      profit_target_percent: null, // two-phase, not a single percent
      minimum_trading_days: 5,
      maximum_trading_days: null,
      payout_cycle_days: 14,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, step2Id, [
      {
        phase_number: 1,
        phase_name: "Phase 1 Evaluation",
        profit_target: 8,
        profit_target_type: "percent",
        max_daily_drawdown: 4,
        max_total_drawdown: 10,
        min_trading_days: 5,
        time_limit_days: 60,
      },
      {
        phase_number: 2,
        phase_name: "Phase 2 Evaluation",
        profit_target: 5,
        profit_target_type: "percent",
        max_daily_drawdown: 4,
        max_total_drawdown: 10,
        min_trading_days: 5,
        time_limit_days: 60,
      },
    ]);
    phasesCount += 2;

    await upsertAccountOffers(client, step2Id, [
      { account_size: 100000, fee_amount: 3000 },
      { account_size: 200000, fee_amount: 4500 },
      { account_size: 500000, fee_amount: 7500 },
      { account_size: 1000000, fee_amount: 12999 },
      { account_size: 2000000, fee_amount: 17500 },
      { account_size: 2500000, fee_amount: 28000 },
    ]);
    offersCount += 6;

    // DhanFunded instruments
    for (const code of ["NIFTY", "BANKNIFTY", "SENSEX"]) {
      await linkInstrument(client, instantId, code);
      await linkInstrument(client, step1Id, code);
      await linkInstrument(client, step2Id, code);
    }

    // ============================================================
    // 2. FUNDEDWEALTH (fundedwealth.com)
    // ============================================================
    const fwId = await upsertCompany(client, {
      slug: "fundedwealth",
      name: "FundedWealth",
      brand_name: "FundedWealth",
      legal_entity_name: null,
      company_description:
        "The AI-first proprietary trading firm Indian traders can finally trust and stay disciplined with. FundedWealth runs structured evaluations on a single tech platform — built for Indian traders who care about process, not promises.",
      official_website: COMPANY_SOURCE_URL.fundedwealth.website,
      logo_url: "/logos/fundedwealth.png",
      country: "India",
      state: null,
      city: null,
      registered_address: null,
      cin: null,
      gstin: null,
      founded_year: null,
      incorporation_date: null,
      operating_since: null,
      business_model: "Simulated trading evaluation",
      trading_environment: "Simulated",
      regulatory_status:
        "A technology and assessment platform — not a SEBI-registered broker, advisor, or portfolio manager.",
      company_status: "Active",
      verification_status: "Information sourced",
      featured: false,
      has_conflict: false,
      conflict_notes: null,
    });
    companiesCount++;

    await upsertContact(client, fwId, {
      contact_type: "email",
      contact_value: "support@fundedwealth.com",
      label: "Support Email",
      source_url: COMPANY_SOURCE_URL.fundedwealth.about,
    });
    contactsCount++;

    await upsertSource(client, fwId, null, {
      source_type: "Official website",
      source_url: COMPANY_SOURCE_URL.fundedwealth.website,
      source_title: "FundedWealth — Home",
      content_summary: "Structured simulated trading evaluations for Indian traders.",
      verification_status: "Information sourced",
    });
    sourcesCount++;
    await upsertSource(client, fwId, null, {
      source_type: "Official pricing page",
      source_url: COMPANY_SOURCE_URL.fundedwealth.plans,
      source_title: "Plans & Pricing — FundedWealth",
      content_summary: "Flash, Instant, 1-Step and 2-Step evaluation plans with fees from ₹1,999.",
      verification_status: "Information sourced",
    });
    sourcesCount++;

    // --- Flash Funding ---
    const fwFlashId = await upsertProgramme(client, fwId, {
      programme_name: "Flash Funding",
      programme_slug: "flash-funding",
      programme_type: "Other",
      description:
        "One-phase evaluation with no profit target. 2% daily loss limit and 4% max drawdown. 24-hour time limit.",
      evaluation_type: "Flash Funding",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "On request",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.fundedwealth.plans,
    });
    programmesCount++;

    await upsertProgrammeRules(client, fwFlashId, {
      daily_drawdown_percent: 2,
      maximum_drawdown_percent: 4,
      profit_target_percent: null,
      minimum_trading_days: null,
      maximum_trading_days: null,
      payout_cycle_days: null,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, fwFlashId, [
      {
        phase_number: 1,
        phase_name: "Flash Funding Stage",
        profit_target: null,
        profit_target_type: "none",
        max_daily_drawdown: 2,
        max_total_drawdown: 4,
        min_trading_days: null,
        time_limit_days: 1,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, fwFlashId, [
      { account_size: 50000, fee_amount: 1999 },
    ]);
    offersCount++;

    // --- Instant Funding ---
    const fwInstantId = await upsertProgramme(client, fwId, {
      programme_name: "Instant Funding",
      programme_slug: "instant-funding",
      programme_type: "Instant",
      description:
        "Instant funded account with no profit target. 3% daily loss limit and 5% max drawdown. Unlimited time.",
      evaluation_type: "Instant Funded Account",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "On request",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.fundedwealth.plans,
    });
    programmesCount++;

    await upsertProgrammeRules(client, fwInstantId, {
      daily_drawdown_percent: 3,
      maximum_drawdown_percent: 5,
      profit_target_percent: null,
      minimum_trading_days: 7,
      maximum_trading_days: null,
      payout_cycle_days: null,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, fwInstantId, [
      {
        phase_number: 1,
        phase_name: "Instant Funded Stage",
        profit_target: null,
        profit_target_type: "none",
        max_daily_drawdown: 3,
        max_total_drawdown: 5,
        min_trading_days: 7,
        time_limit_days: null,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, fwInstantId, [
      { account_size: 100000, fee_amount: 4999 },
    ]);
    offersCount++;

    // --- 1-Step Evaluation ---
    const fwStep1Id = await upsertProgramme(client, fwId, {
      programme_name: "1-Step Evaluation",
      programme_slug: "1-step-evaluation",
      programme_type: "1-Step",
      description:
        "Single-phase 10% profit target evaluation. 3% daily loss limit and 6% max drawdown. 5 minimum trading days.",
      evaluation_type: "1-Step Simulated Evaluation",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "On request",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.fundedwealth.plans,
    });
    programmesCount++;

    await upsertProgrammeRules(client, fwStep1Id, {
      daily_drawdown_percent: 3,
      maximum_drawdown_percent: 6,
      profit_target_percent: 10,
      minimum_trading_days: 5,
      maximum_trading_days: null,
      payout_cycle_days: null,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, fwStep1Id, [
      {
        phase_number: 1,
        phase_name: "1-Step Evaluation",
        profit_target: 10,
        profit_target_type: "percent",
        max_daily_drawdown: 3,
        max_total_drawdown: 6,
        min_trading_days: 5,
        time_limit_days: null,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, fwStep1Id, [
      { account_size: 100000, fee_amount: 2999 },
      { account_size: 500000, fee_amount: 11999 },
      { account_size: 1000000, fee_amount: 21999 },
      { account_size: 2500000, fee_amount: 48499 },
      { account_size: 5000000, fee_amount: 65000 },
    ]);
    offersCount += 5;

    // --- 2-Step Evaluation ---
    const fwStep2Id = await upsertProgramme(client, fwId, {
      programme_name: "2-Step Evaluation",
      programme_slug: "2-step-evaluation",
      programme_type: "2-Step",
      description:
        "Two-phase evaluation: 8% then 5% profit targets. 3% daily loss limit and 8% max drawdown.",
      evaluation_type: "2-Step Simulated Evaluation",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "On request",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.fundedwealth.plans,
    });
    programmesCount++;

    await upsertProgrammeRules(client, fwStep2Id, {
      daily_drawdown_percent: 3,
      maximum_drawdown_percent: 8,
      profit_target_percent: null,
      minimum_trading_days: 5,
      maximum_trading_days: null,
      payout_cycle_days: null,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, fwStep2Id, [
      {
        phase_number: 1,
        phase_name: "Phase 1",
        profit_target: 8,
        profit_target_type: "percent",
        max_daily_drawdown: 3,
        max_total_drawdown: 8,
        min_trading_days: 5,
        time_limit_days: null,
      },
      {
        phase_number: 2,
        phase_name: "Phase 2",
        profit_target: 5,
        profit_target_type: "percent",
        max_daily_drawdown: 3,
        max_total_drawdown: 8,
        min_trading_days: 5,
        time_limit_days: null,
      },
    ]);
    phasesCount += 2;

    await upsertAccountOffers(client, fwStep2Id, [
      { account_size: 500000, fee_amount: 11999 },
    ]);
    offersCount++;

    for (const code of ["NIFTY", "BANKNIFTY", "SENSEX"]) {
      await linkInstrument(client, fwFlashId, code);
      await linkInstrument(client, fwInstantId, code);
      await linkInstrument(client, fwStep1Id, code);
      await linkInstrument(client, fwStep2Id, code);
    }

    // ============================================================
    // 3. MYFUNDEDDESK (myfundeddesk.com)
    // ============================================================
    const mfdId = await upsertCompany(client, {
      slug: "myfundeddesk",
      name: "MyFundedDesk",
      brand_name: "MyFundedDesk",
      legal_entity_name: null,
      company_description:
        "A prop desk built for Indian options traders. MyFundedDesk gives traders a fair way to show they can manage risk on NIFTY, BANK NIFTY and SENSEX options, without putting their own savings on the line.",
      official_website: COMPANY_SOURCE_URL.myfundeddesk.website,
      logo_url: "/logos/myfundeddesk.svg",
      country: "India",
      state: null,
      city: null,
      registered_address: null,
      cin: null,
      gstin: null,
      founded_year: null,
      incorporation_date: null,
      operating_since: null,
      business_model: "Simulated trading evaluation",
      trading_environment: "Simulated",
      regulatory_status:
        "Not a broker and does not give investment advice. Accounts are simulated; no real securities are bought or sold.",
      company_status: "Active",
      verification_status: "Information sourced",
      featured: false,
      has_conflict: false,
      conflict_notes: null,
    });
    companiesCount++;

    await upsertContact(client, mfdId, {
      contact_type: "email",
      contact_value: "support@myfundeddesk.com",
      label: "Support Email",
      source_url: COMPANY_SOURCE_URL.myfundeddesk.about,
    });
    contactsCount++;

    await upsertSource(client, mfdId, null, {
      source_type: "Official website",
      source_url: COMPANY_SOURCE_URL.myfundeddesk.website,
      source_title: "MyFundedDesk — Home",
      content_summary: "Simulated trading evaluations for traders of Indian index options.",
      verification_status: "Information sourced",
    });
    sourcesCount++;
    await upsertSource(client, mfdId, null, {
      source_type: "Official programme rules",
      source_url: COMPANY_SOURCE_URL.myfundeddesk.challenges,
      source_title: "Challenges and Pricing — MyFundedDesk",
      content_summary: "Two Step, One Step and Instant Fund challenge plans with fees.",
      verification_status: "Information sourced",
    });
    sourcesCount++;

    // --- Two Step ---
    const mfdTwoStepId = await upsertProgramme(client, mfdId, {
      programme_name: "Two Step Challenge",
      programme_slug: "two-step-challenge",
      programme_type: "2-Step",
      description:
        "Two-phase evaluation: 10% then 8% profit targets. 4% daily loss limit and 8% max loss limit. Up to 90% profit split.",
      evaluation_type: "2-Step Simulated Evaluation",
      account_currency: "INR",
      profit_share_min: 90,
      profit_share_max: 90,
      payout_frequency: "Every 7 days",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.myfundeddesk.challenges,
    });
    programmesCount++;

    await upsertProgrammeRules(client, mfdTwoStepId, {
      daily_drawdown_percent: 4,
      maximum_drawdown_percent: 8,
      profit_target_percent: null,
      minimum_trading_days: null,
      maximum_trading_days: null,
      payout_cycle_days: 7,
      profit_split: "90%",
    });

    await upsertChallengePhases(client, mfdTwoStepId, [
      {
        phase_number: 1,
        phase_name: "Phase 1",
        profit_target: 10,
        profit_target_type: "percent",
        max_daily_drawdown: 4,
        max_total_drawdown: 8,
        min_trading_days: null,
        time_limit_days: null,
      },
      {
        phase_number: 2,
        phase_name: "Phase 2",
        profit_target: 8,
        profit_target_type: "percent",
        max_daily_drawdown: 4,
        max_total_drawdown: 8,
        min_trading_days: null,
        time_limit_days: null,
      },
    ]);
    phasesCount += 2;

    await upsertAccountOffers(client, mfdTwoStepId, [
      { account_size: 100000, fee_amount: 2399 },
      { account_size: 500000, fee_amount: 3599 },
      { account_size: 1000000, fee_amount: 7199 },
      { account_size: 5000000, fee_amount: 11999 },
      { account_size: 10000000, fee_amount: 23999 },
    ]);
    offersCount += 5;

    // --- One Step ---
    const mfdOneStepId = await upsertProgramme(client, mfdId, {
      programme_name: "One Step Challenge",
      programme_slug: "one-step-challenge",
      programme_type: "1-Step",
      description:
        "Single-phase 10% profit target evaluation. 3% daily loss limit and 6% max loss limit. Up to 80% profit split.",
      evaluation_type: "1-Step Simulated Evaluation",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "Every 7 days",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.myfundeddesk.challenges,
    });
    programmesCount++;

    await upsertProgrammeRules(client, mfdOneStepId, {
      daily_drawdown_percent: 3,
      maximum_drawdown_percent: 6,
      profit_target_percent: 10,
      minimum_trading_days: null,
      maximum_trading_days: null,
      payout_cycle_days: 7,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, mfdOneStepId, [
      {
        phase_number: 1,
        phase_name: "1-Step Evaluation",
        profit_target: 10,
        profit_target_type: "percent",
        max_daily_drawdown: 3,
        max_total_drawdown: 6,
        min_trading_days: null,
        time_limit_days: null,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, mfdOneStepId, [
      { account_size: 100000, fee_amount: 2999 },
      { account_size: 500000, fee_amount: 4599 },
      { account_size: 1000000, fee_amount: 8399 },
      { account_size: 5000000, fee_amount: 15599 },
      { account_size: 10000000, fee_amount: 27599 },
    ]);
    offersCount += 5;

    // --- Instant Fund ---
    const mfdInstantId = await upsertProgramme(client, mfdId, {
      programme_name: "Instant Fund",
      programme_slug: "instant-fund",
      programme_type: "Instant",
      description:
        "Instant funded account with no profit target. 3% daily loss limit and 5% max loss limit. Up to 80% profit split.",
      evaluation_type: "Instant Funded Account",
      account_currency: "INR",
      profit_share_min: 80,
      profit_share_max: 80,
      payout_frequency: "Every 7 days",
      payout_method: "UPI / Bank Transfer",
      refundable_fee: null,
      source_url: COMPANY_SOURCE_URL.myfundeddesk.challenges,
    });
    programmesCount++;

    await upsertProgrammeRules(client, mfdInstantId, {
      daily_drawdown_percent: 3,
      maximum_drawdown_percent: 5,
      profit_target_percent: null,
      minimum_trading_days: null,
      maximum_trading_days: null,
      payout_cycle_days: 7,
      profit_split: "80%",
    });

    await upsertChallengePhases(client, mfdInstantId, [
      {
        phase_number: 1,
        phase_name: "Instant Funded Stage",
        profit_target: null,
        profit_target_type: "none",
        max_daily_drawdown: 3,
        max_total_drawdown: 5,
        min_trading_days: null,
        time_limit_days: null,
      },
    ]);
    phasesCount++;

    await upsertAccountOffers(client, mfdInstantId, [
      { account_size: 100000, fee_amount: 3599 },
      { account_size: 500000, fee_amount: 5999 },
      { account_size: 1000000, fee_amount: 9599 },
      { account_size: 5000000, fee_amount: 17999 },
      { account_size: 10000000, fee_amount: 29999 },
    ]);
    offersCount += 5;

    for (const code of ["NIFTY", "BANKNIFTY", "SENSEX", "FINNIFTY"]) {
      await linkInstrument(client, mfdTwoStepId, code);
      await linkInstrument(client, mfdOneStepId, code);
      await linkInstrument(client, mfdInstantId, code);
    }

    // Update import log
    const report = {
      companies_upserted: companiesCount,
      programmes_upserted: programmesCount,
      account_offers_upserted: offersCount,
      challenge_phases_upserted: phasesCount,
      sources_upserted: sourcesCount,
      contacts_upserted: contactsCount,
      firms: ["DhanFunded", "FundedWealth", "MyFundedDesk"],
    };

    await client.query(
      `update public.data_import_logs
       set status = 'succeeded',
           companies_processed = $1,
           programmes_processed = $2,
           offers_processed = $3,
           report = $4::jsonb,
           completed_at = now()
       where id = $5`,
      [companiesCount, programmesCount, offersCount, JSON.stringify(report), logId]
    );

    await client.query("COMMIT");
    console.log("SEED ADDITIONAL FIRMS SUCCEEDED:", JSON.stringify(report, null, 2));
  } catch (err) {
    await client.query("ROLLBACK");
    if (logId) {
      await pool
        .query(
          `update public.data_import_logs set status = 'failed', notes = $1, completed_at = now() where id = $2`,
          [err instanceof Error ? err.message : String(err), logId]
        )
        .catch(() => {});
    }
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

async function upsertCompany(
  client: PoolClient,
  c: {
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
    business_model: string;
    trading_environment: string;
    regulatory_status: string;
    company_status: string;
    verification_status: string;
    featured: boolean;
    has_conflict: boolean;
    conflict_notes: string | null;
  }
): Promise<string> {
  const res = await client.query<{ id: string }>(
    `insert into public.companies (
      name, slug, brand_name, legal_entity_name, company_description,
      official_website, logo_url, country, state, city, registered_address,
      cin, gstin, founded_year, incorporation_date, operating_since,
      business_model, trading_environment, regulatory_status, company_status,
      verification_status, featured, has_conflict, conflict_notes,
      updated_at, last_verified_at
    ) values (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16,
      $17, $18, $19, $20,
      $21, $22, $23, $24,
      now(), now()
    )
    on conflict (slug) do update set
      name = excluded.name,
      brand_name = excluded.brand_name,
      legal_entity_name = excluded.legal_entity_name,
      company_description = excluded.company_description,
      official_website = excluded.official_website,
      country = excluded.country,
      state = excluded.state,
      city = excluded.city,
      registered_address = excluded.registered_address,
      business_model = excluded.business_model,
      trading_environment = excluded.trading_environment,
      regulatory_status = excluded.regulatory_status,
      company_status = excluded.company_status,
      verification_status = excluded.verification_status,
      featured = excluded.featured,
      has_conflict = excluded.has_conflict,
      conflict_notes = excluded.conflict_notes,
      updated_at = now(),
      last_verified_at = now()
    returning id`,
    [
      c.name, c.slug, c.brand_name, c.legal_entity_name, c.company_description,
      c.official_website, c.logo_url, c.country, c.state, c.city, c.registered_address,
      c.cin, c.gstin, c.founded_year, c.incorporation_date, c.operating_since,
      c.business_model, c.trading_environment, c.regulatory_status, c.company_status,
      c.verification_status, c.featured, c.has_conflict, c.conflict_notes,
    ]
  );
  return res.rows[0].id;
}

async function upsertContact(
  client: PoolClient,
  companyId: string,
  ct: { contact_type: string; contact_value: string; label: string; source_url: string }
): Promise<void> {
  await client.query(
    `insert into public.company_contacts (
      company_id, contact_type, contact_value, label, source_url, last_verified_at
    ) values ($1, $2, $3, $4, $5, now())
    on conflict (company_id, contact_type, contact_value) do update set
      label = excluded.label,
      source_url = excluded.source_url,
      last_verified_at = now()`,
    [companyId, ct.contact_type, ct.contact_value, ct.label, ct.source_url]
  );
}

async function upsertSource(
  client: PoolClient,
  companyId: string,
  programmeId: string | null,
  s: {
    source_type: string;
    source_url: string;
    source_title: string;
    content_summary: string;
    verification_status: string;
  }
): Promise<void> {
  await client.query(
    `insert into public.company_sources (
      company_id, programme_id, source_type, source_url, source_title, content_summary, verification_status, extracted_at
    ) values ($1, $2, $3, $4, $5, $6, $7, now())
    on conflict (company_id, source_type, source_url) do update set
      source_title = excluded.source_title,
      content_summary = excluded.content_summary,
      verification_status = excluded.verification_status,
      extracted_at = now()`,
    [
      companyId, programmeId, s.source_type, s.source_url, s.source_title,
      s.content_summary, s.verification_status,
    ]
  );
}

async function upsertProgramme(
  client: PoolClient,
  companyId: string,
  p: {
    programme_name: string;
    programme_slug: string;
    programme_type: string;
    description: string;
    evaluation_type: string;
    account_currency: string;
    profit_share_min: number;
    profit_share_max: number;
    payout_frequency: string;
    payout_method: string;
    refundable_fee: boolean | null;
    source_url: string;
  }
): Promise<string> {
  const res = await client.query<{ id: string }>(
    `insert into public.programmes (
      company_id, programme_name, programme_slug, programme_type, description,
      evaluation_type, account_currency, profit_share_min, profit_share_max,
      payout_frequency, payout_method, refundable_fee, active, source_url,
      last_verified_at, updated_at
    ) values (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9,
      $10, $11, $12, true, $13,
      now(), now()
    )
    on conflict (company_id, programme_slug) do update set
      programme_name = excluded.programme_name,
      programme_type = excluded.programme_type,
      description = excluded.description,
      evaluation_type = excluded.evaluation_type,
      account_currency = excluded.account_currency,
      profit_share_min = excluded.profit_share_min,
      profit_share_max = excluded.profit_share_max,
      payout_frequency = excluded.payout_frequency,
      payout_method = excluded.payout_method,
      refundable_fee = excluded.refundable_fee,
      source_url = excluded.source_url,
      last_verified_at = now(),
      updated_at = now()
    returning id`,
    [
      companyId,
      p.programme_name,
      p.programme_slug,
      p.programme_type,
      p.description,
      p.evaluation_type,
      p.account_currency,
      p.profit_share_min,
      p.profit_share_max,
      p.payout_frequency,
      p.payout_method,
      p.refundable_fee,
      p.source_url,
    ]
  );
  return res.rows[0].id;
}

async function upsertProgrammeRules(
  client: PoolClient,
  programmeId: string,
  r: {
    daily_drawdown_percent: number;
    maximum_drawdown_percent: number;
    profit_target_percent: number | null;
    minimum_trading_days: number | null;
    maximum_trading_days: number | null;
    payout_cycle_days: number | null;
    profit_split: string;
  }
): Promise<void> {
  await client.query(
    `insert into public.programme_rules (
      programme_id, daily_drawdown_percent, maximum_drawdown_percent, drawdown_method,
      profit_target_percent, minimum_trading_days, maximum_trading_days,
      payout_cycle_days, profit_split, source_url, last_verified_at
    ) values (
      $1, $2, $3, 'Static',
      $4, $5, $6,
      $7, $8, $9, now()
    )
    on conflict (programme_id) do update set
      daily_drawdown_percent = excluded.daily_drawdown_percent,
      maximum_drawdown_percent = excluded.maximum_drawdown_percent,
      profit_target_percent = excluded.profit_target_percent,
      minimum_trading_days = excluded.minimum_trading_days,
      maximum_trading_days = excluded.maximum_trading_days,
      payout_cycle_days = excluded.payout_cycle_days,
      profit_split = excluded.profit_split,
      last_verified_at = now()`,
    [
      programmeId,
      r.daily_drawdown_percent,
      r.maximum_drawdown_percent,
      r.profit_target_percent,
      r.minimum_trading_days,
      r.maximum_trading_days,
      r.payout_cycle_days,
      r.profit_split,
      null,
    ]
  );
}

async function upsertChallengePhases(
  client: PoolClient,
  programmeId: string,
  phases: Array<{
    phase_number: number;
    phase_name: string;
    profit_target: number | null;
    profit_target_type: string | null;
    max_daily_drawdown: number;
    max_total_drawdown: number;
    min_trading_days: number | null;
    max_trading_days?: number | null;
    time_limit_days: number | null;
  }>
): Promise<void> {
  for (const ph of phases) {
    await client.query(
      `insert into public.challenge_phases (
        programme_id, phase_number, phase_name, profit_target, profit_target_type,
        max_daily_drawdown, max_total_drawdown, drawdown_type,
        min_trading_days, max_trading_days, time_limit_days, notes
      ) values ($1, $2, $3, $4, $5,
        $6, $7, 'Static',
        $8, $9, $10, null
      )
      on conflict (programme_id, phase_number) do update set
        phase_name = excluded.phase_name,
        profit_target = excluded.profit_target,
        profit_target_type = excluded.profit_target_type,
        max_daily_drawdown = excluded.max_daily_drawdown,
        max_total_drawdown = excluded.max_total_drawdown,
        min_trading_days = excluded.min_trading_days,
        time_limit_days = excluded.time_limit_days`,
      [
        programmeId,
        ph.phase_number,
        ph.phase_name,
        ph.profit_target,
        ph.profit_target_type,
        ph.max_daily_drawdown,
        ph.max_total_drawdown,
        ph.min_trading_days,
        ph.max_trading_days ?? null,
        ph.time_limit_days,
      ]
    );
  }
}

async function upsertAccountOffers(
  client: PoolClient,
  programmeId: string,
  offers: Array<{ account_size: number; fee_amount: number }>
): Promise<void> {
  for (const off of offers) {
    await client.query(
      `insert into public.account_offers (
        programme_id, account_size, account_currency, fee_amount, fee_currency,
        fee_includes_gst, active, source_url, last_verified_at
      ) values ($1, $2, 'INR', $3, 'INR',
        true, true, null, now()
      )
      on conflict (programme_id, account_size, account_currency) do update set
        fee_amount = excluded.fee_amount,
        fee_currency = excluded.fee_currency,
        active = excluded.active,
        last_verified_at = now()`,
      [programmeId, off.account_size, off.fee_amount]
    );
  }
}

async function linkInstrument(
  client: PoolClient,
  programmeId: string,
  code: string
): Promise<void> {
  await client.query(
    `insert into public.programme_instruments (programme_id, instrument_id)
     select $1, id from public.instruments where code = $2
     on conflict do nothing`,
    [programmeId, code]
  );
}

main().catch((err) => {
  console.error("SEED ADDITIONAL FIRMS FAILED:", err);
  process.exit(1);
});
