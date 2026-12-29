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

const OFFERS: Array<{ programmeSlug: string; accountSize: number; feeAmount: number; sourceUrl: string }> = [
  // Track 02 1-Step Challenge (official challenges page): 1L/2L/3L/5L/10L
  { programmeSlug: "1-step-challenge", accountSize: 100000, feeAmount: 2999, sourceUrl: "https://www.indifunded.com/challenges" },
  { programmeSlug: "1-step-challenge", accountSize: 200000, feeAmount: 5499, sourceUrl: "https://www.indifunded.com/challenges" },
  { programmeSlug: "1-step-challenge", accountSize: 300000, feeAmount: 7999, sourceUrl: "https://www.indifunded.com/challenges" },
  { programmeSlug: "1-step-challenge", accountSize: 500000, feeAmount: 12999, sourceUrl: "https://www.indifunded.com/challenges" },
  { programmeSlug: "1-step-challenge", accountSize: 1000000, feeAmount: 24999, sourceUrl: "https://www.indifunded.com/challenges" },
];

async function main() {
  const envName = process.argv[2] ?? "production";
  const caBundle = "C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt";
  if (!process.env.SSL_CERT_FILE && existsSync(caBundle)) process.env.SSL_CERT_FILE = caBundle;
  const pool = getCloudPool(envName);
  const client = await pool.connect();
  const report = { offers_upserted: 0, rules_updated: 0, sources_upserted: 0, programmes_touched: [] as string[] };
  try {
    await client.query("BEGIN");
    const companyRes = await client.query<{ id: string }>(`select id from public.companies where slug='indifunded' limit 1`);
    if (companyRes.rows.length === 0) throw new Error("indifunded company not found");
    const companyId = companyRes.rows[0].id;

    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, verification_status, source_snapshot, extracted_at)
       values ($1,'Official pricing page',$2,'IndiFunded Challenges',$3,'Information sourced',$4::jsonb, now())
       on conflict (company_id, source_type, source_url) do update set
         source_title=excluded.source_title, content_summary=excluded.content_summary, verification_status=excluded.verification_status, source_snapshot=excluded.source_snapshot, extracted_at=now()`,
      [companyId, "https://www.indifunded.com/challenges", "Official challenge pricing/rules for Track 01 Classic, Track 02 Instant Funding, and Track 02 1-Step Challenge.", JSON.stringify({ checked_at: "2026-12-29", note: "1-Step sizes/fees captured from official challenges page; Instant has intraday/EOD trailing options with different totals (base fees already stored)." })]
    );
    report.sources_upserted++;

    // 1-Step rules confirmed on official page.
    await client.query(
      `update public.programme_rules set daily_drawdown_percent=$2, maximum_drawdown_percent=$3, profit_target_percent=$4, minimum_trading_days=$5, payout_cycle_days=$6, profit_split=$7, source_url=$8, last_verified_at=now()
       where programme_id=(select id from public.programmes where company_id=$1 and programme_slug='1-step-challenge')`,
      [companyId, 3, 6, 10, 3, 14, "80%", "https://www.indifunded.com/challenges"]
    );
    report.rules_updated++;

    for (const o of OFFERS) {
      const prog = await client.query<{ id: string; programme_name: string }>(`select id, programme_name from public.programmes where company_id=$1 and programme_slug=$2`, [companyId, o.programmeSlug]);
      if (prog.rows.length === 0) throw new Error(`programme not found: ${o.programmeSlug}`);
      await client.query(
        `insert into public.account_offers (programme_id, account_size, account_currency, fee_amount, fee_currency, fee_includes_gst, active, source_url, last_verified_at)
         values ($1,$2,'INR',$3,'INR',null,true,$4,now())
         on conflict (programme_id, account_size, account_currency) do update set
           fee_amount=excluded.fee_amount, fee_currency=excluded.fee_currency, active=true, source_url=excluded.source_url, last_verified_at=now()`,
        [prog.rows[0].id, o.accountSize, o.feeAmount, o.sourceUrl]
      );
      report.offers_upserted++;
      if (!report.programmes_touched.includes(prog.rows[0].programme_name)) report.programmes_touched.push(prog.rows[0].programme_name);
    }

    await client.query("COMMIT");
    console.log("SEED INDIFUNDED MISSING SUCCEEDED:", JSON.stringify(report, null, 2));
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => { console.error("SEED INDIFUNDED MISSING FAILED:", err); process.exit(1); });
