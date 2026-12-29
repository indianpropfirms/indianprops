import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { Pool } from "pg";

type DbTokenOutput = {
  host: string;
  port: number;
  user: string;
  password?: string;
  token?: string;
  database: string;
};

function getCloudPool(envName: string): Pool {
  const raw = execSync(
    `aws amplifygen3 db token --env ${envName} --output json`,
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

const SOURCE_HOME = "https://www.propatrade.com/";
const SOURCE_RULES = "https://www.propatrade.com/usage-guidelines";
const SOURCE_REFUND = "https://www.propatrade.com/legal/refund-policy";

// Standard (Boost OFF) offers sourced from https://www.propatrade.com/#pricing.
// For 1L/5L/10L the displayed discounted fee is inclusive of 18% GST.
// For 25L/50L/1Cr/2Cr the site displays base fee + 18% GST with an explicit Total;
// we store the final Total INR (inclusive of 18% GST) so comparisons are apples-to-apples.
const FASTTRACK_OFFERS = [
  { size: 100000, original: 5280, total: 3739, includesGst: true },
  { size: 500000, original: 13200, total: 9129, includesGst: true },
  { size: 1000000, original: 25850, total: 18259, includesGst: true },
  { size: 2500000, original: 45696, total: 34785, includesGst: true },
  { size: 5000000, original: 91392, total: 46857, includesGst: true },
];

const PROTRACK_OFFERS = [
  { size: 100000, original: 4800, total: 3399, includesGst: true },
  { size: 500000, original: 12000, total: 8299, includesGst: true },
  { size: 1000000, original: 23500, total: 16599, includesGst: true },
  { size: 2500000, original: 41542, total: 31623, includesGst: true },
  { size: 5000000, original: 83084, total: 42597, includesGst: true },
  { size: 10000000, original: 166168, total: 68321, includesGst: true },
  { size: 20000000, original: 332337, total: 136643, includesGst: true },
];

async function main() {
  const envName = process.argv[2] ?? "production";
  const caBundle = "C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt";
  if (!process.env.SSL_CERT_FILE && existsSync(caBundle)) {
    process.env.SSL_CERT_FILE = caBundle;
  }

  const pool = getCloudPool(envName);
  const client = await pool.connect();
  let logId: string | null = null;

  try {
    await client.query("BEGIN");

    const logRes = await client.query<{ id: string }>(
      `insert into public.data_import_logs (import_name, status, notes)
       values ($1, 'started', $2) returning id`,
      [
        `seed-propatrade-complete (${envName})`,
        "Complete official PropaTrade 2-Step FastTrack & ProTrack pricing, rules, and conflict notes from https://www.propatrade.com/.",
      ]
    );
    logId = logRes.rows[0].id;

    const compRes = await client.query<{ id: string }>(
      `select id from public.companies where slug = 'propatrade' limit 1`
    );
    if (compRes.rows.length === 0) {
      throw new Error("PropaTrade company row not found.");
    }
    const companyId = compRes.rows[0].id;

    // Update conflict notes to capture the verified cross-page discrepancies
    await client.query(
      `update public.companies
       set has_conflict = true,
           conflict_notes = $2,
           verification_status = 'Partially verified',
           last_verified_at = now(),
           updated_at = now()
       where id = $1`,
      [
        companyId,
        "Homepage (#pricing) & /usage-guidelines conflict with /trading-rules on profit targets (ProTrack 10%/5%, FastTrack 8%/6% vs 8%/5% generic), max loss & drawdown type (Static 8%/10% vs trailing/high-water 10%), min days (FastTrack 0 vs 5), and consistency rule. Inactivity rule also differs (/usage-guidelines: 30 days vs /legal/refund-policy: 90 days). /stipend-share lists Crypto alongside UPI/Bank whereas /usage-guidelines lists UPI/Bank only. Note: /pricing returns 404; pricing lives on /#pricing. Earlier UPGRADED20 banner coupon expired 20 Dec 2026.",
      ]
    );

    // Update programmes metadata
    const ftRes = await client.query<{ id: string }>(
      `update public.programmes
       set profit_share_min = null,
           profit_share_max = 70,
           payout_frequency = 'First after 15 trading days, then bi-weekly (Standard) or Daily (Boost)',
           payout_method = 'UPI / Indian Bank Transfer (TDS deducted)',
           refundable_fee = false,
           source_url = $2,
           last_verified_at = now(),
           updated_at = now()
       where company_id = $1 and programme_slug = '2-step-fasttrack'
       returning id`,
      [companyId, SOURCE_HOME]
    );
    const ptRes = await client.query<{ id: string }>(
      `update public.programmes
       set profit_share_min = 70,
           profit_share_max = 85,
           payout_frequency = 'First after 25 trading days, then monthly (Standard) or 10 trading days, then bi-weekly (Boost)',
           payout_method = 'UPI / Indian Bank Transfer (TDS deducted)',
           refundable_fee = false,
           source_url = $2,
           last_verified_at = now(),
           updated_at = now()
       where company_id = $1 and programme_slug = '2-step-protrack'
       returning id`,
      [companyId, SOURCE_HOME]
    );

    if (ftRes.rows.length === 0 || ptRes.rows.length === 0) {
      throw new Error("Expected both 2-step-fasttrack and 2-step-protrack programmes.");
    }
    const fastTrackId = ftRes.rows[0].id;
    const proTrackId = ptRes.rows[0].id;

    // Upsert FastTrack offers
    for (const o of FASTTRACK_OFFERS) {
      await client.query(
        `insert into public.account_offers (
          programme_id, account_size, account_currency, fee_amount, fee_currency,
          fee_includes_gst, original_fee, discounted_fee, active, source_url, last_verified_at
        ) values ($1, $2, 'INR', $3, 'INR', $4, $5, null, true, $6, now())
        on conflict (programme_id, account_size, account_currency) do update set
          fee_amount = excluded.fee_amount,
          fee_currency = excluded.fee_currency,
          fee_includes_gst = excluded.fee_includes_gst,
          original_fee = excluded.original_fee,
          discounted_fee = null,
          active = true,
          source_url = excluded.source_url,
          last_verified_at = now()`,
        [fastTrackId, o.size, o.total, o.includesGst, o.original, SOURCE_HOME]
      );
    }

    // Upsert ProTrack offers
    for (const o of PROTRACK_OFFERS) {
      await client.query(
        `insert into public.account_offers (
          programme_id, account_size, account_currency, fee_amount, fee_currency,
          fee_includes_gst, original_fee, discounted_fee, active, source_url, last_verified_at
        ) values ($1, $2, 'INR', $3, 'INR', $4, $5, null, true, $6, now())
        on conflict (programme_id, account_size, account_currency) do update set
          fee_amount = excluded.fee_amount,
          fee_currency = excluded.fee_currency,
          fee_includes_gst = excluded.fee_includes_gst,
          original_fee = excluded.original_fee,
          discounted_fee = null,
          active = true,
          source_url = excluded.source_url,
          last_verified_at = now()`,
        [proTrackId, o.size, o.total, o.includesGst, o.original, SOURCE_HOME]
      );
    }

    // Upsert FastTrack phases
    const ftPhases = [
      {
        phase_number: 1,
        phase_name: "Phase 1 Evaluation",
        profit_target: 8,
        max_daily_drawdown: 3,
        max_total_drawdown: 8,
        min_trading_days: 0,
        time_limit_days: 90,
        notes: "Option selling disallowed on 1L, allowed on 5L–50L. Overnight/weekend holding allowed. Stop-loss optional.",
      },
      {
        phase_number: 2,
        phase_name: "Phase 2 Verification",
        profit_target: 6,
        max_daily_drawdown: 3,
        max_total_drawdown: 8,
        min_trading_days: 0,
        time_limit_days: 45,
        notes: "Funded Consultant stage adds mandatory SL within 120s (soft breach) and 1% max floating loss (soft breach).",
      },
    ];
    for (const ph of ftPhases) {
      await client.query(
        `insert into public.challenge_phases (
          programme_id, phase_number, phase_name, profit_target, profit_target_type,
          max_daily_drawdown, max_total_drawdown, drawdown_type, min_trading_days,
          max_trading_days, time_limit_days, consistency_rule, notes
        ) values ($1, $2, $3, $4, 'percent', $5, $6, 'Static', $7, null, $8, null, $9)
        on conflict (programme_id, phase_number) do update set
          phase_name = excluded.phase_name,
          profit_target = excluded.profit_target,
          profit_target_type = 'percent',
          max_daily_drawdown = excluded.max_daily_drawdown,
          max_total_drawdown = excluded.max_total_drawdown,
          drawdown_type = 'Static',
          min_trading_days = excluded.min_trading_days,
          max_trading_days = null,
          time_limit_days = excluded.time_limit_days,
          notes = excluded.notes`,
        [
          fastTrackId,
          ph.phase_number,
          ph.phase_name,
          ph.profit_target,
          ph.max_daily_drawdown,
          ph.max_total_drawdown,
          ph.min_trading_days,
          ph.time_limit_days,
          ph.notes,
        ]
      );
    }

    // Upsert ProTrack phases (corrected to 10%/5% target, 5% daily, 10% max, 5 min days per live site)
    const ptPhases = [
      {
        phase_number: 1,
        phase_name: "Phase 1 Evaluation",
        profit_target: 10,
        max_daily_drawdown: 5,
        max_total_drawdown: 10,
        min_trading_days: 5,
        time_limit_days: 90,
        notes: "Option selling disallowed on 1L, allowed on 5L–2Cr. Overnight/weekend holding allowed. Stop-loss optional.",
      },
      {
        phase_number: 2,
        phase_name: "Phase 2 Verification",
        profit_target: 5,
        max_daily_drawdown: 5,
        max_total_drawdown: 10,
        min_trading_days: 5,
        time_limit_days: 45,
        notes: "Funded Consultant stage adds mandatory SL within 120s (hard breach) and 2% max open risk.",
      },
    ];
    for (const ph of ptPhases) {
      await client.query(
        `insert into public.challenge_phases (
          programme_id, phase_number, phase_name, profit_target, profit_target_type,
          max_daily_drawdown, max_total_drawdown, drawdown_type, min_trading_days,
          max_trading_days, time_limit_days, consistency_rule, notes
        ) values ($1, $2, $3, $4, 'percent', $5, $6, 'Static', $7, null, $8, null, $9)
        on conflict (programme_id, phase_number) do update set
          phase_name = excluded.phase_name,
          profit_target = excluded.profit_target,
          profit_target_type = 'percent',
          max_daily_drawdown = excluded.max_daily_drawdown,
          max_total_drawdown = excluded.max_total_drawdown,
          drawdown_type = 'Static',
          min_trading_days = excluded.min_trading_days,
          max_trading_days = null,
          time_limit_days = excluded.time_limit_days,
          notes = excluded.notes`,
        [
          proTrackId,
          ph.phase_number,
          ph.phase_name,
          ph.profit_target,
          ph.max_daily_drawdown,
          ph.max_total_drawdown,
          ph.min_trading_days,
          ph.time_limit_days,
          ph.notes,
        ]
      );
    }

    // Update programme_rules for both tracks
    await client.query(
      `update public.programme_rules
       set daily_drawdown_percent = 3,
           maximum_drawdown_percent = 8,
           drawdown_method = 'Static',
           profit_target_percent = 8,
           minimum_trading_days = 0,
           maximum_trading_days = null,
           overnight_trading_allowed = true,
           weekend_trading_allowed = true,
           stop_loss_required = true,
           payout_cycle_days = 15,
           minimum_payout = 1000,
           payout_currency = 'INR',
           profit_split = 'Up to 70%',
           refund_policy = 'Non-refundable (48h unused goodwill & duplicate payment exceptions only)',
           additional_rules = 'Funded Consultant stage: mandatory SL within 120s (soft breach), 1% max floating loss (soft breach). 25L/50L fees stored incl. 18% GST total (base ₹29,479 / ₹39,709 + 18% GST). Boost add-on enables daily stipends.',
           source_url = $2,
           last_verified_at = now()
       where programme_id = $1`,
      [fastTrackId, SOURCE_RULES]
    );

    await client.query(
      `update public.programme_rules
       set daily_drawdown_percent = 5,
           maximum_drawdown_percent = 10,
           drawdown_method = 'Static',
           profit_target_percent = 10,
           minimum_trading_days = 5,
           maximum_trading_days = null,
           overnight_trading_allowed = true,
           weekend_trading_allowed = true,
           stop_loss_required = true,
           payout_cycle_days = 25,
           minimum_payout = 1000,
           payout_currency = 'INR',
           profit_split = 'Up to 70% (Standard) / up to 85% (Boost)',
           refund_policy = 'Non-refundable (48h unused goodwill & duplicate payment exceptions only)',
           additional_rules = 'Funded Consultant stage: mandatory SL within 120s (hard breach), 2% max open risk (waived for first 3 withdrawals). 25L/50L/1Cr/2Cr fees stored incl. 18% GST total. Boost add-on enables 10 trading days first stipend then bi-weekly.',
           source_url = $2,
           last_verified_at = now()
       where programme_id = $1`,
      [proTrackId, SOURCE_RULES]
    );

    // Record refund policy & usage guidelines sources
    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, source_snapshot)
       values ($1, 'Official programme rules', $2, 'PropaTrade Usage Guidelines', 'Confirms Static drawdown rules, FastTrack vs ProTrack phase limits, withdrawal minimum ₹1,000, and trading hours.', $3::jsonb)
       on conflict (company_id, source_type, source_url) do update set
         source_title = excluded.source_title,
         content_summary = excluded.content_summary,
         source_snapshot = excluded.source_snapshot,
         extracted_at = now()`,
      [companyId, SOURCE_RULES, JSON.stringify({ checked_at: "2026-12-29" })]
    );
    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, source_snapshot)
       values ($1, 'Official terms', $2, 'PropaTrade Refund Policy', 'All commitment fees are non-refundable as a general rule; 48h unused goodwill & duplicate payment exceptions.', $3::jsonb)
       on conflict (company_id, source_type, source_url) do update set
         source_title = excluded.source_title,
         content_summary = excluded.content_summary,
         source_snapshot = excluded.source_snapshot,
         extracted_at = now()`,
      [companyId, SOURCE_REFUND, JSON.stringify({ checked_at: "2026-12-29" })]
    );

    const report = {
      firm: "PropaTrade",
      fasttrack_offers_upserted: FASTTRACK_OFFERS.length,
      protrack_offers_upserted: PROTRACK_OFFERS.length,
      phases_updated: 4,
    };

    await client.query(
      `update public.data_import_logs
       set status = 'succeeded',
           companies_processed = 1,
           programmes_processed = 2,
           offers_processed = $1,
           report = $2::jsonb,
           completed_at = now()
       where id = $3`,
      [FASTTRACK_OFFERS.length + PROTRACK_OFFERS.length, JSON.stringify(report), logId]
    );

    await client.query("COMMIT");
    console.log("SEED PROPATRADE COMPLETE SUCCEEDED:", JSON.stringify(report, null, 2));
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

main().catch((err) => {
  console.error("SEED PROPATRADE COMPLETE FAILED:", err);
  process.exit(1);
});
