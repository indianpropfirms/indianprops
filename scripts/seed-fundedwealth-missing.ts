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

// Official base fees from https://www.fundedwealth.com/plans/ and each plan detail page (checked 2026-12-29).
// Active promo codes (e.g., NEWYEAR2027) are not stored as universal discounts.
const OFFERS: Array<{ programmeSlug: string; accountSize: number; feeAmount: number; sourceUrl: string }> = [
  // Flash Funding: 50K - 25L
  { programmeSlug: "flash-funding", accountSize: 50000, feeAmount: 1999, sourceUrl: "https://www.fundedwealth.com/plans/flash/50k/" },
  { programmeSlug: "flash-funding", accountSize: 100000, feeAmount: 3499, sourceUrl: "https://www.fundedwealth.com/plans/flash/1-lakh/" },
  { programmeSlug: "flash-funding", accountSize: 250000, feeAmount: 7499, sourceUrl: "https://www.fundedwealth.com/plans/flash/2-5-lakh/" },
  { programmeSlug: "flash-funding", accountSize: 500000, feeAmount: 11499, sourceUrl: "https://www.fundedwealth.com/plans/flash/5-lakh/" },
  { programmeSlug: "flash-funding", accountSize: 1000000, feeAmount: 19499, sourceUrl: "https://www.fundedwealth.com/plans/flash/10-lakh/" },
  { programmeSlug: "flash-funding", accountSize: 2500000, feeAmount: 42500, sourceUrl: "https://www.fundedwealth.com/plans/flash/25-lakh/" },
  // Instant Funding: 1L - 45L
  { programmeSlug: "instant-funding", accountSize: 100000, feeAmount: 4999, sourceUrl: "https://www.fundedwealth.com/plans/instant/1-lakh/" },
  { programmeSlug: "instant-funding", accountSize: 500000, feeAmount: 10999, sourceUrl: "https://www.fundedwealth.com/plans/instant/5-lakh/" },
  { programmeSlug: "instant-funding", accountSize: 1000000, feeAmount: 17999, sourceUrl: "https://www.fundedwealth.com/plans/instant/10-lakh/" },
  { programmeSlug: "instant-funding", accountSize: 2500000, feeAmount: 29999, sourceUrl: "https://www.fundedwealth.com/plans/instant/25-lakh/" },
  { programmeSlug: "instant-funding", accountSize: 4500000, feeAmount: 79000, sourceUrl: "https://www.fundedwealth.com/plans/instant/45-lakh/" },
  // 1-Step Evaluation: 1L - 50L
  { programmeSlug: "1-step-evaluation", accountSize: 100000, feeAmount: 2999, sourceUrl: "https://www.fundedwealth.com/plans/1-step/1-lakh/" },
  { programmeSlug: "1-step-evaluation", accountSize: 500000, feeAmount: 11999, sourceUrl: "https://www.fundedwealth.com/plans/1-step/5-lakh/" },
  { programmeSlug: "1-step-evaluation", accountSize: 1000000, feeAmount: 21999, sourceUrl: "https://www.fundedwealth.com/plans/1-step/10-lakh/" },
  { programmeSlug: "1-step-evaluation", accountSize: 2500000, feeAmount: 48499, sourceUrl: "https://www.fundedwealth.com/plans/1-step/25-lakh/" },
  { programmeSlug: "1-step-evaluation", accountSize: 5000000, feeAmount: 65000, sourceUrl: "https://www.fundedwealth.com/plans/1-step/50-lakh/" },
  // 2-Step Evaluation: 5L - 50L
  { programmeSlug: "2-step-evaluation", accountSize: 500000, feeAmount: 11999, sourceUrl: "https://www.fundedwealth.com/plans/2-step/5-lakh/" },
  { programmeSlug: "2-step-evaluation", accountSize: 1000000, feeAmount: 21999, sourceUrl: "https://www.fundedwealth.com/plans/2-step/10-lakh/" },
  { programmeSlug: "2-step-evaluation", accountSize: 2500000, feeAmount: 48499, sourceUrl: "https://www.fundedwealth.com/plans/2-step/25-lakh/" },
  { programmeSlug: "2-step-evaluation", accountSize: 5000000, feeAmount: 72000, sourceUrl: "https://www.fundedwealth.com/plans/2-step/50-lakh/" },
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
    const companyRes = await client.query<{ id: string }>(`select id from public.companies where slug='fundedwealth' limit 1`);
    if (companyRes.rows.length === 0) throw new Error("fundedwealth company not found");
    const companyId = companyRes.rows[0].id;

    await client.query(
      `insert into public.company_sources (company_id, source_type, source_url, source_title, content_summary, verification_status, source_snapshot, extracted_at)
       values ($1,'Official pricing page',$2,'FundedWealth Plans & Pricing',$3,'Information sourced',$4::jsonb, now())
       on conflict (company_id, source_type, source_url) do update set
         source_title=excluded.source_title, content_summary=excluded.content_summary, verification_status=excluded.verification_status, source_snapshot=excluded.source_snapshot, extracted_at=now()`,
      [companyId, "https://www.fundedwealth.com/plans/", "Official comparison table and base pricing for Flash, Instant, 1-Step, and 2-Step (20 size/plan combinations).", JSON.stringify({ checked_at: "2026-12-29", note: "Base fees only; active promo code NEWYEAR2027 not stored as universal discount" })]
    );
    report.sources_upserted++;

    const rules: Array<{ slug: string; daily: number | null; max: number | null; target: number | null; minDays: number | null; split: string }> = [
      { slug: "flash-funding", daily: 2, max: 4, target: null, minDays: null, split: "80%" },
      { slug: "instant-funding", daily: 3, max: 5, target: null, minDays: 7, split: "80%" },
      { slug: "1-step-evaluation", daily: 3, max: 6, target: 10, minDays: 5, split: "80% (80%-90% funded)" },
      // 2-Step has two phase targets (8% / 5%), stored in challenge_phases; keep single-value field NULL.
      { slug: "2-step-evaluation", daily: 3, max: 8, target: null, minDays: 5, split: "80% (80%-90% funded)" },
    ];
    for (const r of rules) {
      await client.query(
        `update public.programme_rules
         set daily_drawdown_percent=$3, maximum_drawdown_percent=$4, profit_target_percent=$5, minimum_trading_days=$6, profit_split=$7,
             source_url=$8, last_verified_at=now()
         where programme_id=(select id from public.programmes where company_id=$1 and programme_slug=$2)`,
        [companyId, r.slug, r.daily, r.max, r.target, r.minDays, r.split, "https://www.fundedwealth.com/plans/"]
      );
      report.rules_updated++;
    }

    for (const o of OFFERS) {
      const prog = await client.query<{ id: string; programme_name: string }>(`select id, programme_name from public.programmes where company_id=$1 and programme_slug=$2`, [companyId, o.programmeSlug]);
      if (prog.rows.length === 0) throw new Error(`programme not found: ${o.programmeSlug}`);
      await client.query(
        `insert into public.account_offers (programme_id, account_size, account_currency, fee_amount, fee_currency, active, source_url, last_verified_at)
         values ($1,$2,'INR',$3,'INR',true,$4,now())
         on conflict (programme_id, account_size, account_currency) do update set
           fee_amount=excluded.fee_amount, fee_currency=excluded.fee_currency, active=true, source_url=excluded.source_url, last_verified_at=now()`,
        [prog.rows[0].id, o.accountSize, o.feeAmount, o.sourceUrl]
      );
      report.offers_upserted++;
      if (!report.programmes_touched.includes(prog.rows[0].programme_name)) report.programmes_touched.push(prog.rows[0].programme_name);
    }

    await client.query("COMMIT");
    console.log("SEED FUNDEDWEALTH MISSING SUCCEEDED:", JSON.stringify(report, null, 2));
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => { console.error("SEED FUNDEDWEALTH MISSING FAILED:", err); process.exit(1); });
