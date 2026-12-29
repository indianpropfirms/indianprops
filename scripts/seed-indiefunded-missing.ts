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
  // 1-Step (official pricing: 1L/2L/3L/5L/10L) - standard fees incl. GST
  { programmeSlug: "1-step", accountSize: 100000, feeAmount: 2999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 200000, feeAmount: 4999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 300000, feeAmount: 6999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 500000, feeAmount: 9999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "1-step", accountSize: 1000000, feeAmount: 16999, sourceUrl: "https://www.indiefunded.in/pricing" },
  // Instant (official pricing: 50K/1L/2L/3L/5L/10L) - standard fees incl. GST
  { programmeSlug: "instant", accountSize: 50000, feeAmount: 2999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 100000, feeAmount: 4999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 200000, feeAmount: 8999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 300000, feeAmount: 12999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 500000, feeAmount: 15999, sourceUrl: "https://www.indiefunded.in/pricing" },
  { programmeSlug: "instant", accountSize: 1000000, feeAmount: 24999, sourceUrl: "https://www.indiefunded.in/pricing" },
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
    const companyRes = await client.query<{ id: string }>(`select id from public.companies where slug='indiefunded' limit 1`);
    if (companyRes.rows.length === 0) throw new Error("indiefunded company not found");
    const companyId = companyRes.rows[0].id;

    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, verification_status, source_snapshot, extracted_at)
       values ($1,'Official pricing page',$2,'IndieFunded Pricing',$3,'Information sourced',$4::jsonb, now())
       on conflict (company_id, source_type, source_url) do update set
         source_title=excluded.source_title, content_summary=excluded.content_summary, verification_status=excluded.verification_status, source_snapshot=excluded.source_snapshot, extracted_at=now()`,
      [companyId, "https://www.indiefunded.in/pricing", "Official challenge pricing for 2-Step, 1-Step, and Instant (EOD trailing) with INR fees incl. GST.", JSON.stringify({ checked_at: "2026-12-29", note: "Standard fees captured; INDIE10 promo shown on site not stored as a universal discount" })]
    );
    report.sources_upserted++;

    // 1-Step: 10% target, 3% daily, 6% max (official pricing page).
    await client.query(
      `update public.programme_rules set daily_drawdown_percent=$2, maximum_drawdown_percent=$3, profit_target_percent=$4, minimum_trading_days=$5, payout_cycle_days=$6, profit_split=$7, source_url=$8, last_verified_at=now()
       where programme_id=(select id from public.programmes where company_id=$1 and programme_slug='1-step')`,
      [companyId, 3, 6, 10, 3, 14, "80% Bi-weekly / 90% Monthly", "https://www.indiefunded.in/pricing"]
    );
    report.rules_updated++;
    // Instant: no target, 3% daily, 5% trailing (EOD option shown on pricing).
    await client.query(
      `update public.programme_rules set daily_drawdown_percent=$2, maximum_drawdown_percent=$3, profit_target_percent=$4, minimum_trading_days=$5, payout_cycle_days=$6, profit_split=$7, drawdown_method=$8, source_url=$9, last_verified_at=now()
       where programme_id=(select id from public.programmes where company_id=$1 and programme_slug='instant')`,
      [companyId, 3, 5, null, 3, 14, "80% Bi-weekly / 90% Monthly", "Trailing (EOD option available)", "https://www.indiefunded.in/pricing"]
    );
    report.rules_updated++;

    for (const o of OFFERS) {
      const prog = await client.query<{ id: string; programme_name: string }>(`select id, programme_name from public.programmes where company_id=$1 and programme_slug=$2`, [companyId, o.programmeSlug]);
      if (prog.rows.length === 0) throw new Error(`programme not found: ${o.programmeSlug}`);
      await client.query(
        `insert into public.account_offers (programme_id, account_size, account_currency, fee_amount, fee_currency, fee_includes_gst, active, source_url, last_verified_at)
         values ($1,$2,'INR',$3,'INR',true,true,$4,now())
         on conflict (programme_id, account_size, account_currency) do update set
           fee_amount=excluded.fee_amount, fee_currency=excluded.fee_currency, fee_includes_gst=excluded.fee_includes_gst, active=true, source_url=excluded.source_url, last_verified_at=now()`,
        [prog.rows[0].id, o.accountSize, o.feeAmount, o.sourceUrl]
      );
      report.offers_upserted++;
      if (!report.programmes_touched.includes(prog.rows[0].programme_name)) report.programmes_touched.push(prog.rows[0].programme_name);
    }

    await client.query("COMMIT");
    console.log("SEED INDIEFUNDED MISSING SUCCEEDED:", JSON.stringify(report, null, 2));
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => { console.error("SEED INDIEFUNDED MISSING FAILED:", err); process.exit(1); });
