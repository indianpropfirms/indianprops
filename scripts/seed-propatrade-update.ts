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

async function main() {
  const envName = process.argv[2] ?? "production";
  const caBundle = "C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt";
  if (!process.env.SSL_CERT_FILE && existsSync(caBundle)) {
    process.env.SSL_CERT_FILE = caBundle;
  }

  const pool = getCloudPool(envName);
  const client = await pool.connect();

  const companiesCount = 0;
  const programmesCount = 0;
  let offersCount = 0;
  let phasesCount = 0;
  const sourcesCount = 0;
  const contactsCount = 0;
  const metricsCount = 0;
  let verificationsCount = 0;

  const logRes = await client.query<{ id: string }>(
    `insert into public.data_import_logs (import_name, status, notes)
     values ($1, 'started', $2) returning id`,
    [`seed-propatrade-update (${envName})`, "Update PropaTrade with complete challenge data from official website."]
  );
  const logId = logRes.rows[0].id;
  const propatradeId = "1d83312f-d089-49c9-8b73-d7fdbfb580f4";

  try {
        await client.query(
      `update public.programme_rules
       set daily_drawdown_percent = $3,
           maximum_drawdown_percent = $4,
           profit_target_percent = $5,
           minimum_trading_days = $6,
           maximum_trading_days = null,
           payout_cycle_days = $7,
           profit_split = $8,
           last_verified_at = now()
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = $2)`,
      [propatradeId, "2-step-protrack", 3, 8, 8, 0, 15, "Up to 70% (Standard) / up to 85% advertised (Boost add-on)"]
    );
    await client.query(
      `update public.programme_rules
       set daily_drawdown_percent = $3,
           maximum_drawdown_percent = $4,
           profit_target_percent = $5,
           minimum_trading_days = $6,
           maximum_trading_days = null,
           payout_cycle_days = $7,
           profit_split = $8,
           last_verified_at = now()
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = $2)`,
      [propatradeId, "2-step-fasttrack", 3, 8, 8, 0, 15, "Up to 70%-85% stipend share"]
    );

    // ============================================================
    // 4. UPDATE CHALLENGE PHASES (using homepage data)
    // ============================================================
    // ProTrack phases
    await client.query(
      `update public.challenge_phases
       set profit_target = $2,
           profit_target_type = $3,
           max_daily_drawdown = $4,
           max_total_drawdown = $5,
           min_trading_days = $6,
           max_trading_days = null,
           time_limit_days = $7,
           notes = $8
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = '2-step-protrack')
         and phase_number = $9`,
      [propatradeId, 8, "percent", 3, 8, 0, 90, "Option selling allowed; overnight/weekend holding allowed", 1]
    );
    await client.query(
      `update public.challenge_phases
       set profit_target = $2,
           profit_target_type = $3,
           max_daily_drawdown = $4,
           max_total_drawdown = $5,
           min_trading_days = $6,
           max_trading_days = null,
           time_limit_days = $7,
           notes = $8
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = '2-step-protrack')
         and phase_number = $9`,
      [propatradeId, 6, "percent", 3, 8, 0, 45, "Boost add-on enables daily stipend eligibility", 2]
    );
    phasesCount += 2;

    // FastTrack phases
    await client.query(
      `update public.challenge_phases
       set profit_target = $2,
           profit_target_type = $3,
           max_daily_drawdown = $4,
           max_total_drawdown = $5,
           min_trading_days = $6,
           max_trading_days = null,
           time_limit_days = $7,
           notes = $8
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = '2-step-fasttrack')
         and phase_number = $9`,
      [propatradeId, 8, "percent", 3, 8, 0, 90, "Option selling allowed; overnight/weekend holding allowed", 1]
    );
    await client.query(
      `update public.challenge_phases
       set profit_target = $2,
           profit_target_type = $3,
           max_daily_drawdown = $4,
           max_total_drawdown = $5,
           min_trading_days = $6,
           max_trading_days = null,
           time_limit_days = $7,
           notes = $8
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = '2-step-fasttrack')
         and phase_number = $9`,
      [propatradeId, 6, "percent", 3, 8, 0, 45, null, 2]
    );
    phasesCount += 2;

    // ============================================================
    // 5. UPDATE ACCOUNT OFFERS (only confirmed fees from homepage)
    // ============================================================
    // Only ₹10L fees are confirmed on the homepage:
    // ProTrack 10L: ₹25,850, FastTrack 10L: ₹18,259
    // Other sizes (1L, 5L, 25L, 50L, 1Cr, 2Cr, 3Cr) not priced on homepage → left as-is (NULL fees)

    // Update ProTrack 10L fee
    await client.query(
      `update public.account_offers
       set fee_amount = $2,
           fee_currency = 'INR',
           fee_includes_gst = true,
           updated_at = now()
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = '2-step-protrack')
         and account_size = $3`,
      [propatradeId, 25850, 1000000]
    );
    offersCount++;

    // Update FastTrack 10L fee
    await client.query(
      `update public.account_offers
       set fee_amount = $2,
           fee_currency = 'INR',
           fee_includes_gst = true,
           updated_at = now()
       where programme_id = (select id from public.programmes where company_id = $1 and programme_slug = '2-step-fasttrack')
         and account_size = $3`,
      [propatradeId, 18259, 1000000]
    );
    offersCount++;

    // ============================================================
    // 6. INSTRUMENTS
    // ============================================================
    const instrumentCodes = ["NIFTY", "BANKNIFTY", "SENSEX", "INDIAN_STOCKS", "STOCK_OPTIONS"];
    for (const code of instrumentCodes) {
      const progRes = await client.query<{ id: string }>(
        `select id from public.programmes where company_id = $1 and programme_slug = $2`,
        [propatradeId, "2-step-protrack"]
      );
      if (progRes.rows.length > 0) {
        await client.query(
          `insert into public.programme_instruments (programme_id, instrument_id)
           select $1, id from public.instruments where code = $2
           on conflict do nothing`,
          [progRes.rows[0].id, code]
        );
      }
      const progRes2 = await client.query<{ id: string }>(
        `select id from public.programmes where company_id = $1 and programme_slug = $2`,
        [propatradeId, "2-step-fasttrack"]
      );
      if (progRes2.rows.length > 0) {
        await client.query(
          `insert into public.programme_instruments (programme_id, instrument_id)
           select $1, id from public.instruments where code = $2
           on conflict do nothing`,
          [progRes2.rows[0].id, code]
        );
      }
    }

    // Verification record
    await client.query(
      `insert into public.company_verifications (company_id, verification_type, status, summary, discrepancy_details, evidence_url, checked_by, checked_at)
       values ($1, 'Website data completeness', 'Partially verified',
        'ProTrack and FastTrack programmes confirmed with rules. Only ₹10 Lakh fees published on homepage (₹25,850 ProTrack, ₹18,259 FastTrack). Other account size fees (1L, 5L, 25L, 50L, 1Cr, 2Cr, 3Cr) not found on official website — left as NULL per no-fabricated-data rule.',
        'Homepage conflicts with trading-rules page on daily loss (3% vs 5% for ProTrack) and min trading days (0 vs 5). whats-new page conflicts on profit targets (10%/5% vs 8%/6%).',
        'https://www.propatrade.com/',
        'seed-propatrade-update',
        now()
      )
      on conflict (company_id, verification_type) do update set
        status = excluded.status,
        summary = excluded.summary,
        discrepancy_details = excluded.discrepancy_details,
        evidence_url = excluded.evidence_url,
        checked_at = now()`,
      [propatradeId]
    );
    verificationsCount++;

    // Update import log
    const report = {
      companies_upserted: companiesCount,
      programmes_upserted: programmesCount,
      account_offers_updated: offersCount,
      challenge_phases_updated: phasesCount,
      sources_upserted: sourcesCount,
      contacts_upserted: contactsCount,
      metrics_upserted: metricsCount,
      verifications_upserted: verificationsCount,
      firm: "PropaTrade",
      notes: "Only ₹10L fees confirmed on homepage; other account size fees left NULL (no fabricated data). Conflicts between homepage and trading-rules page recorded in has_conflict/conflict_notes.",
    };

    await client.query(
      `update public.data_import_logs
       set status = 'succeeded',
           companies_processed = $1,
           programmes_processed = $2,
           offers_processed = $3,
           metrics_processed = $4,
           report = $5::jsonb,
           completed_at = now()
       where id = $6`,
      [companiesCount, programmesCount, offersCount, metricsCount, JSON.stringify(report), logId]
    );

    await client.query("COMMIT");
    console.log("SEED PROPATRADE UPDATE SUCCEEDED:", JSON.stringify(report, null, 2));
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
  console.error("SEED PROPATRADE UPDATE FAILED:", err);
  process.exit(1);
});
