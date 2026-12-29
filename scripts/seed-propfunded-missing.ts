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
  const awsBin = "C:\\Users\\Admin\\AppData\\Local\\Programs\\Amazon\\AWSCLIV2\\aws.exe";
  const raw = execSync(`\"${awsBin}\" amplifygen3 db token --env ${envName} --output json`, { encoding: "utf8" });
  const parsed = JSON.parse(raw) as DbTokenOutput;
  const password = parsed.token ?? parsed.password;
  if (!password) throw new Error("No token/password returned by aws amplifygen3 db token.");
  return new Pool({ host: parsed.host, port: parsed.port, user: parsed.user, password, database: parsed.database, ssl: { rejectUnauthorized: true } });
}

// Official fees (incl. GST) from https://propfunded.in/pricing, checked 2026-12-29.
const OFFERS: Array<{ programmeSlug: string; accountSize: number; feeAmount: number; sourceUrl: string }> = [
  // 2-Step Assessment: 1L - 25L
  { programmeSlug: "2-step", accountSize: 100000, feeAmount: 2900, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "2-step", accountSize: 200000, feeAmount: 4700, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "2-step", accountSize: 500000, feeAmount: 7500, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "2-step", accountSize: 1000000, feeAmount: 12600, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "2-step", accountSize: 2000000, feeAmount: 18000, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "2-step", accountSize: 2500000, feeAmount: 33000, sourceUrl: "https://propfunded.in/pricing" },
  // 1-Step Assessment: 1L - 25L
  { programmeSlug: "1-step", accountSize: 100000, feeAmount: 4400, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 200000, feeAmount: 6400, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 500000, feeAmount: 13200, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 1000000, feeAmount: 18500, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 2500000, feeAmount: 29500, sourceUrl: "https://propfunded.in/pricing" },
  // Instant Funding: 1L - 25L (table value used; see conflict note for 25L)
  { programmeSlug: "instant", accountSize: 100000, feeAmount: 5900, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 200000, feeAmount: 10200, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 500000, feeAmount: 17500, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 1000000, feeAmount: 25500, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 2000000, feeAmount: 42000, sourceUrl: "https://propfunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 2500000, feeAmount: 52500, sourceUrl: "https://propfunded.in/pricing" },
];

const CONFLICT_NOTES = "Official /pricing page intro states 'the largest Instant Funding account is ₹65,000', while the Instant table lists ₹52,500 for ₹25L. Table value (₹52,500) stored and discrepancy recorded. Official /challenges page also conflicts on Instant news participation: card says 'Allowed', notes section says 'Restricted on Instant accounts'.";

async function main() {
  const envName = process.argv[2] ?? "production";
  const caBundle = "C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt";
  if (!process.env.SSL_CERT_FILE && existsSync(caBundle)) process.env.SSL_CERT_FILE = caBundle;
  const pool = getCloudPool(envName);
  const client = await pool.connect();
  const report = { offers_upserted: 0, rules_updated: 0, phases_updated: 0, sources_upserted: 0, verifications_upserted: 0, conflicts_recorded: true };
  try {
    await client.query("BEGIN");
    const companyRes = await client.query<{ id: string }>(`select id from public.companies where slug='propfunded' limit 1`);
    if (companyRes.rows.length === 0) throw new Error("propfunded company not found");
    const companyId = companyRes.rows[0].id;

    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, verification_status, source_snapshot, extracted_at)
       values ($1,'Official pricing page',$2,'PropFunded Pricing',$3,'Information sourced',$4::jsonb, now())
       on conflict (company_id, source_type, source_url) do update set
         source_title=excluded.source_title, content_summary=excluded.content_summary, verification_status=excluded.verification_status, source_snapshot=excluded.source_snapshot, extracted_at=now()`,
      [companyId, "https://propfunded.in/pricing", "Official INR fees (incl. GST) for 2-Step, 1-Step, and Instant across all published account sizes.", JSON.stringify({ checked_at: "2026-12-29", conflict: CONFLICT_NOTES })]
    );
    report.sources_upserted++;
    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, verification_status, source_snapshot, extracted_at)
       values ($1,'Official programme rules',$2,'PropFunded Challenges',$3,'Information sourced',$4::jsonb, now())
       on conflict (company_id, source_type, source_url) do update set
         source_title=excluded.source_title, content_summary=excluded.content_summary, verification_status=excluded.verification_status, source_snapshot=excluded.source_snapshot, extracted_at=now()`,
      [companyId, "https://propfunded.in/challenges", "Profit targets, daily/max drawdowns, min active days, max one-day profit (40% of target), and Instant consistency rule (30% best day).", JSON.stringify({ checked_at: "2026-12-29", news_instant_conflict: true })]
    );
    report.sources_upserted++;

    await client.query(
      `update public.companies set has_conflict=true, conflict_notes=$2, verification_status='Partially verified', last_verified_at=now(), updated_at=now() where id=$1`,
      [companyId, CONFLICT_NOTES]
    );

    await client.query(
      `insert into public.company_verifications (company_id, verification_type, status, summary, discrepancy_details, evidence_url, checked_by, checked_at)
       values ($1,'Pricing and rules completeness','Partially verified','All 17 published account-size fees and rules confirmed from official pricing/challenges pages.',$2,'https://propfunded.in/pricing','seed-propfunded-missing',now())
       on conflict (company_id, verification_type) do update set
         status=excluded.status, summary=excluded.summary, discrepancy_details=excluded.discrepancy_details, evidence_url=excluded.evidence_url, checked_at=now()`,
      [companyId, CONFLICT_NOTES]
    );
    report.verifications_upserted++;

    // Rules confirmed from /challenges and /pricing.
    const rules: Array<{ slug: string; daily: number; max: number; target: number | null; minDays: number; maxDays: number | null; windowDays: number | null }> = [
      { slug: "2-step", daily: 4, max: 10, target: null, minDays: 5, maxDays: 60, windowDays: 60 },
      { slug: "1-step", daily: 4, max: 8, target: 10, minDays: 5, maxDays: 45, windowDays: 45 },
      { slug: "instant", daily: 3, max: 6, target: 5, minDays: 5, maxDays: 30, windowDays: 30 },
    ];
    for (const r of rules) {
      await client.query(
        `update public.programme_rules
         set daily_drawdown_percent=$3, maximum_drawdown_percent=$4, profit_target_percent=$5,
             minimum_trading_days=$6, maximum_trading_days=$7, payout_cycle_days=14,
             additional_rules=$8, source_url=$9, last_verified_at=now()
         where programme_id=(select id from public.programmes where company_id=$1 and programme_slug=$2)`,
        [companyId, r.slug, r.daily, r.max, r.target, r.minDays, r.maxDays,
         "Max one-day profit: 40% of target. Instant consistency: best day <=30% of total profits. Daily DD resets 9:15 AM IST; Max DD is trailing from peak until pass.",
         "https://propfunded.in/challenges"]
      );
      report.rules_updated++;
    }

    // Phase windows from pricing table (Assessment Window: 2-Step 60 days, 1-Step 45 days, Instant 30 days).
    await client.query(
      `update public.challenge_phases cp set time_limit_days = 45, max_daily_drawdown = 4, max_total_drawdown = 8, min_trading_days = 5
       where cp.programme_id = (select id from public.programmes where company_id=$1 and programme_slug='1-step')`,
      [companyId]
    );
    report.phases_updated++;
    await client.query(
      `update public.challenge_phases cp set time_limit_days = 30, max_daily_drawdown = 3, max_total_drawdown = 6, min_trading_days = 5
       where cp.programme_id = (select id from public.programmes where company_id=$1 and programme_slug='instant')`,
      [companyId]
    );
    report.phases_updated++;

    for (const o of OFFERS) {
      const prog = await client.query<{ id: string; programme_name: string }>(`select id, programme_name from public.programmes where company_id=$1 and programme_slug=$2`, [companyId, o.programmeSlug]);
      if (prog.rows.length === 0) throw new Error(`programme not found: ${o.programmeSlug}`);
      await client.query(
        `insert into public.account_offers (programme_id, account_size, account_currency, fee_amount, fee_currency, fee_includes_gst, active, source_url, last_verified_at)
         values ($1,$2,'INR',$3,'INR',true,true,$4,now())
         on conflict (programme_id, account_size, account_currency) do update set
           fee_amount=excluded.fee_amount, fee_currency=excluded.fee_currency, fee_includes_gst=true, active=true, source_url=excluded.source_url, last_verified_at=now()`,
        [prog.rows[0].id, o.accountSize, o.feeAmount, o.sourceUrl]
      );
      report.offers_upserted++;
    }

    await client.query("COMMIT");
    console.log("SEED PROPFUNDED MISSING SUCCEEDED:", JSON.stringify(report, null, 2));
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => { console.error("SEED PROPFUNDED MISSING FAILED:", err); process.exit(1); });
