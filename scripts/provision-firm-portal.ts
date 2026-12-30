/**
 * Server-side administrative provisioning for the IndianProps Prop Firm Portal.
 *
 * Usage:
 *   npx tsx scripts/provision-firm-portal.ts [production|preview]
 *   npx tsx scripts/provision-firm-portal.ts production --reset <username>
 *   npx tsx scripts/provision-firm-portal.ts production --disable <username>
 *   npx tsx scripts/provision-firm-portal.ts production --enable <username>
 *
 * Optional environment variables (never commit credentials):
 *   INITIAL_FIRM_PASSWORD  Set a shared initial password for first rollout only.
 *                          When omitted, a unique cryptographically random
 *                          temporary password is generated per firm.
 *   PROVISIONER_LABEL      Actor recorded in the audit log (default: "provisioning-cli").
 *
 * Temporary passwords are printed once to stdout and never stored in plaintext.
 */
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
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

function generatePassword(): string {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = randomBytes(20);
  let value = "";
  for (let i = 0; i < bytes.length; i++) {
    value += alphabet[bytes[i] % alphabet.length];
  }
  return value;
}

async function main() {
  const envName = process.argv[2] ?? "production";
  const flag = process.argv[3];
  const target = process.argv[4]?.trim().toLowerCase();
  const caBundle = "C:\\Program Files\\Git\\mingw64\\etc\\ssl\\certs\\ca-bundle.crt";
  if (!process.env.SSL_CERT_FILE && existsSync(caBundle)) {
    process.env.SSL_CERT_FILE = caBundle;
  }

  const actor = (process.env.PROVISIONER_LABEL ?? "provisioning-cli").slice(0, 120);
  const pool = getCloudPool(envName);

  try {
    if (flag === "--disable" || flag === "--enable") {
      if (!target) throw new Error(`Missing username for ${flag}`);
      const active = flag === "--enable";
      const result = await pool.query(
        `update public.prop_firm_users
         set active = $1, updated_at = now()
         where username = $2
         returning id, company_id, username`,
        [active, target]
      );
      if (result.rowCount === 0) throw new Error(`No firm account: ${target}`);
      if (!active) {
        await pool.query(
          `delete from public.prop_firm_sessions where firm_user_id = $1`,
          [result.rows[0].id]
        );
      }
      await pool.query(
        `insert into public.firm_audit_logs
           (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
         values ($1, 'super_admin', $2, $3, 'prop_firm_user', $4, 'Recorded')`,
        [result.rows[0].company_id, actor, active ? "account_enabled" : "account_disabled", result.rows[0].id]
      );
      console.log(`${active ? "Enabled" : "Disabled"} ${target}`);
      return;
    }

    if (flag === "--reset") {
      if (!target) throw new Error("Missing username for --reset");
      const shared = process.env.INITIAL_FIRM_PASSWORD;
      const tempPassword = shared || generatePassword();
      const hash = await bcrypt.hash(tempPassword, 12);
      const result = await pool.query(
        `update public.prop_firm_users
         set password_hash = $1, must_change_password = true,
             failed_login_count = 0, locked_until = null, updated_at = now()
         where username = $2
         returning id, company_id, username`,
        [hash, target]
      );
      if (result.rowCount === 0) throw new Error(`No firm account: ${target}`);
      await pool.query(
        `delete from public.prop_firm_sessions where firm_user_id = $1`,
        [result.rows[0].id]
      );
      await pool.query(
        `insert into public.firm_audit_logs
           (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
         values ($1, 'super_admin', $2, 'password_reset', 'prop_firm_user', $3, 'Recorded')`,
        [result.rows[0].company_id, actor, result.rows[0].id]
      );
      console.log(`TEMPORARY CREDENTIALS (show once, do not commit):`);
      console.log(`  username: ${target}`);
      console.log(`  password: ${tempPassword}`);
      return;
    }

    if (flag && flag !== "--provision") {
      throw new Error(`Unknown option: ${flag}`);
    }

    const companies = await pool.query<{
      id: string;
      name: string;
      slug: string;
      company_status: string;
    }>(
      `select id, name, slug, company_status
       from public.companies
       where company_status = 'Active'
       order by name asc`
    );

    const shared = process.env.INITIAL_FIRM_PASSWORD;
    const created: { username: string; password: string; firm: string }[] = [];

    for (const company of companies.rows) {
      const existing = await pool.query(
        `select id from public.prop_firm_users where company_id = $1`,
        [company.id]
      );
      if (existing.rowCount && existing.rowCount > 0) continue;

      const username = company.slug.toLowerCase();
      const tempPassword = shared || generatePassword();
      const hash = await bcrypt.hash(tempPassword, 12);
      const inserted = await pool.query<{ id: string }>(
        `insert into public.prop_firm_users
           (company_id, username, password_hash, must_change_password, created_by)
         values ($1, $2, $3, true, $4)
         returning id`,
        [company.id, username, hash, actor]
      );
      await pool.query(
        `insert into public.firm_audit_logs
           (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
         values ($1, 'super_admin', $2, 'account_provisioned', 'prop_firm_user', $3, 'Recorded')`,
        [company.id, actor, inserted.rows[0].id]
      );
      created.push({ username, password: tempPassword, firm: company.name });
    }

    console.log(
      `Provisioned ${created.length} of ${companies.rowCount} active firm(s) on ${envName}.`
    );
    if (created.length > 0) {
      console.log("TEMPORARY CREDENTIALS (show once, do not commit or share insecurely):");
      for (const c of created) {
        console.log(`  ${c.firm} | username: ${c.username} | password: ${c.password}`);
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
