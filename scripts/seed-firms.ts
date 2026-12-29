import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { Pool } from "pg";
import { INSTRUMENTS, SEED_COMPANIES } from "./seed-data";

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
  let couponsCount = 0;
  let metricsCount = 0;

  let logId: string | null = null;

  try {
    await client.query("BEGIN");

    const logRes = await client.query<{ id: string }>(
      `insert into public.data_import_logs (import_name, status, notes)
       values ($1, 'started', $2) returning id`,
      [
        `seed-initial-5-firms (${envName})`,
        "Idempotent upsert of 5 initial Indian trading firms from official websites.",
      ]
    );
    logId = logRes.rows[0].id;

    // 1. Upsert instruments
    const instrumentMap = new Map<string, string>();
    for (const inst of INSTRUMENTS) {
      const res = await client.query<{ id: string }>(
        `insert into public.instruments (code, name, category)
         values ($1, $2, $3)
         on conflict (code) do update set name = excluded.name, category = excluded.category
         returning id`,
        [inst.code, inst.name, inst.category]
      );
      instrumentMap.set(inst.code, res.rows[0].id);
    }

    // 2. Upsert companies & related entities
    for (const c of SEED_COMPANIES) {
      const compRes = await client.query<{ id: string }>(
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
          logo_url = excluded.logo_url,
          country = excluded.country,
          state = excluded.state,
          city = excluded.city,
          registered_address = excluded.registered_address,
          cin = excluded.cin,
          gstin = excluded.gstin,
          founded_year = excluded.founded_year,
          incorporation_date = excluded.incorporation_date,
          operating_since = excluded.operating_since,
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
          c.name,
          c.slug,
          c.brand_name,
          c.legal_entity_name,
          c.company_description,
          c.official_website,
          c.logo_url,
          c.country,
          c.state,
          c.city,
          c.registered_address,
          c.cin,
          c.gstin,
          c.founded_year,
          c.incorporation_date,
          c.operating_since,
          c.business_model,
          c.trading_environment,
          c.regulatory_status,
          c.company_status,
          c.verification_status,
          c.featured,
          c.has_conflict,
          c.conflict_notes,
        ]
      );
      const companyId = compRes.rows[0].id;
      companiesCount++;

      for (const ct of c.contacts) {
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

      for (const s of c.sources) {
        await client.query(
          `insert into public.company_sources (
            company_id, source_type, source_url, source_title, content_summary, source_snapshot
          ) values ($1, $2, $3, $4, $5, $6::jsonb)
          on conflict (company_id, source_type, source_url) do update set
            source_title = excluded.source_title,
            content_summary = excluded.content_summary,
            source_snapshot = excluded.source_snapshot,
            extracted_at = now()`,
          [
            companyId,
            s.source_type,
            s.source_url,
            s.source_title,
            s.content_summary,
            JSON.stringify(s.source_snapshot),
          ]
        );
      }

      for (const m of c.metrics) {
        await client.query(
          `insert into public.company_metrics (
            company_id, metric_name, metric_value, metric_unit, attribution,
            verification_status, source_url, last_verified_at
          ) values ($1, $2, $3, $4, $5, $6, $7, now())
          on conflict (company_id, metric_name, attribution) do update set
            metric_value = excluded.metric_value,
            metric_unit = excluded.metric_unit,
            verification_status = excluded.verification_status,
            source_url = excluded.source_url,
            last_verified_at = now()`,
          [
            companyId,
            m.metric_name,
            m.metric_value,
            m.metric_unit,
            m.attribution,
            m.verification_status,
            m.source_url,
          ]
        );
        metricsCount++;
      }

      for (const v of c.verifications) {
        await client.query(
          `insert into public.company_verifications (
            company_id, verification_type, status, summary, discrepancy_details, evidence_url, checked_by, checked_at
          ) values ($1, $2, $3, $4, $5, $6, 'seed-firms', now())
          on conflict (company_id, verification_type) do update set
            status = excluded.status,
            summary = excluded.summary,
            discrepancy_details = excluded.discrepancy_details,
            evidence_url = excluded.evidence_url,
            checked_at = now()`,
          [
            companyId,
            v.verification_type,
            v.status,
            v.summary,
            v.discrepancy_details,
            v.evidence_url,
          ]
        );
      }

      const progIdBySlug = new Map<string, string>();

      for (const p of c.programmes) {
        const progRes = await client.query<{ id: string }>(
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
        const progId = progRes.rows[0].id;
        progIdBySlug.set(p.programme_slug, progId);
        programmesCount++;

        for (const instCode of p.instruments) {
          const instId = instrumentMap.get(instCode);
          if (instId) {
            await client.query(
              `insert into public.programme_instruments (programme_id, instrument_id)
               values ($1, $2) on conflict do nothing`,
              [progId, instId]
            );
          }
        }

        for (const ph of p.phases) {
          await client.query(
            `insert into public.challenge_phases (
              programme_id, phase_number, phase_name, profit_target, profit_target_type,
              max_daily_drawdown, max_total_drawdown, drawdown_type,
              min_trading_days, max_trading_days, time_limit_days, consistency_rule, notes
            ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            on conflict (programme_id, phase_number) do update set
              phase_name = excluded.phase_name,
              profit_target = excluded.profit_target,
              profit_target_type = excluded.profit_target_type,
              max_daily_drawdown = excluded.max_daily_drawdown,
              max_total_drawdown = excluded.max_total_drawdown,
              drawdown_type = excluded.drawdown_type,
              min_trading_days = excluded.min_trading_days,
              max_trading_days = excluded.max_trading_days,
              time_limit_days = excluded.time_limit_days,
              consistency_rule = excluded.consistency_rule,
              notes = excluded.notes`,
            [
              progId,
              ph.phase_number,
              ph.phase_name,
              ph.profit_target,
              ph.profit_target_type,
              ph.max_daily_drawdown,
              ph.max_total_drawdown,
              ph.drawdown_type,
              ph.min_trading_days,
              ph.max_trading_days,
              ph.time_limit_days,
              ph.consistency_rule,
              ph.notes,
            ]
          );
        }

        for (const off of p.offers) {
          const existingOffer = await client.query<{ id: string; fee_amount: string | null }>(
            `select id, fee_amount from public.account_offers
             where programme_id = $1 and account_size = $2 and account_currency = $3`,
            [progId, off.account_size, off.account_currency]
          );

          const offRes = await client.query<{ id: string }>(
            `insert into public.account_offers (
              programme_id, account_size, account_currency, fee_amount, fee_currency,
              fee_includes_gst, original_fee, discounted_fee, active, source_url, last_verified_at
            ) values ($1, $2, $3, $4, $5, $6, $7, $8, true, $9, now())
            on conflict (programme_id, account_size, account_currency) do update set
              fee_amount = excluded.fee_amount,
              fee_currency = excluded.fee_currency,
              fee_includes_gst = excluded.fee_includes_gst,
              original_fee = excluded.original_fee,
              discounted_fee = excluded.discounted_fee,
              source_url = excluded.source_url,
              last_verified_at = now()
            returning id`,
            [
              progId,
              off.account_size,
              off.account_currency,
              off.fee_amount,
              off.fee_currency,
              off.fee_includes_gst,
              off.original_fee,
              off.discounted_fee,
              off.source_url,
            ]
          );
          offersCount++;

          if (
            existingOffer.rows.length > 0 &&
            existingOffer.rows[0].fee_amount !== (off.fee_amount === null ? null : String(off.fee_amount))
          ) {
            await client.query(
              `insert into public.data_history (
                entity_type, entity_id, company_id, field_name, previous_value, new_value,
                changed_by, change_reason, source_url
              ) values ('programme_fee', $1, $2, 'fee_amount', $3::jsonb, $4::jsonb, 'seed-firms', 'Updated during seed sync', $5)`,
              [
                offRes.rows[0].id,
                companyId,
                JSON.stringify(existingOffer.rows[0].fee_amount),
                JSON.stringify(off.fee_amount),
                off.source_url,
              ]
            );
          }
        }

        const r = p.rules;
        await client.query(
          `insert into public.programme_rules (
            programme_id, daily_drawdown_percent, maximum_drawdown_percent, drawdown_method,
            profit_target_percent, minimum_trading_days, maximum_trading_days,
            news_trading_allowed, overnight_trading_allowed, weekend_trading_allowed,
            algo_trading_allowed, copy_trading_allowed, ea_trading_allowed, hedging_allowed,
            stop_loss_required, maximum_open_positions, payout_cycle_days, payout_processing_days,
            minimum_payout, payout_currency, profit_split, refund_policy, additional_rules,
            source_url, last_verified_at
          ) values (
            $1, $2, $3, $4,
            $5, $6, $7,
            $8, $9, $10,
            $11, $12, $13, $14,
            $15, $16, $17, $18,
            $19, $20, $21, $22, $23,
            $24, now()
          )
          on conflict (programme_id) do update set
            daily_drawdown_percent = excluded.daily_drawdown_percent,
            maximum_drawdown_percent = excluded.maximum_drawdown_percent,
            drawdown_method = excluded.drawdown_method,
            profit_target_percent = excluded.profit_target_percent,
            minimum_trading_days = excluded.minimum_trading_days,
            maximum_trading_days = excluded.maximum_trading_days,
            news_trading_allowed = excluded.news_trading_allowed,
            overnight_trading_allowed = excluded.overnight_trading_allowed,
            weekend_trading_allowed = excluded.weekend_trading_allowed,
            algo_trading_allowed = excluded.algo_trading_allowed,
            copy_trading_allowed = excluded.copy_trading_allowed,
            ea_trading_allowed = excluded.ea_trading_allowed,
            hedging_allowed = excluded.hedging_allowed,
            stop_loss_required = excluded.stop_loss_required,
            maximum_open_positions = excluded.maximum_open_positions,
            payout_cycle_days = excluded.payout_cycle_days,
            payout_processing_days = excluded.payout_processing_days,
            minimum_payout = excluded.minimum_payout,
            payout_currency = excluded.payout_currency,
            profit_split = excluded.profit_split,
            refund_policy = excluded.refund_policy,
            additional_rules = excluded.additional_rules,
            source_url = excluded.source_url,
            last_verified_at = now()`,
          [
            progId,
            r.daily_drawdown_percent,
            r.maximum_drawdown_percent,
            r.drawdown_method,
            r.profit_target_percent,
            r.minimum_trading_days,
            r.maximum_trading_days,
            r.news_trading_allowed,
            r.overnight_trading_allowed,
            r.weekend_trading_allowed,
            r.algo_trading_allowed,
            r.copy_trading_allowed,
            r.ea_trading_allowed,
            r.hedging_allowed,
            r.stop_loss_required,
            r.maximum_open_positions,
            r.payout_cycle_days,
            r.payout_processing_days,
            r.minimum_payout,
            r.payout_currency,
            r.profit_split,
            r.refund_policy,
            r.additional_rules,
            r.source_url,
          ]
        );
      }

      for (const cp of c.coupons) {
        const progId = cp.programme_slug ? (progIdBySlug.get(cp.programme_slug) ?? null) : null;
        await client.query(
          `insert into public.coupons (
            company_id, programme_id, coupon_code, discount_type, discount_value,
            description, expiry_date, terms, official_source_url, status, last_verified_at, updated_at
          ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now(), now())
          on conflict (company_id, coupon_code) do update set
            programme_id = excluded.programme_id,
            discount_type = excluded.discount_type,
            discount_value = excluded.discount_value,
            description = excluded.description,
            expiry_date = excluded.expiry_date,
            terms = excluded.terms,
            official_source_url = excluded.official_source_url,
            status = excluded.status,
            last_verified_at = now(),
            updated_at = now()`,
          [
            companyId,
            progId,
            cp.coupon_code,
            cp.discount_type,
            cp.discount_value,
            cp.description,
            cp.expiry_date,
            cp.terms,
            cp.official_source_url,
            cp.status,
          ]
        );
        couponsCount++;
      }
    }

    const report = {
      companies_upserted: companiesCount,
      programmes_upserted: programmesCount,
      account_offers_upserted: offersCount,
      coupons_upserted: couponsCount,
      metrics_upserted: metricsCount,
      conflicts_flagged: SEED_COMPANIES.filter((c) => c.has_conflict).map((c) => ({
        company: c.name,
        notes: c.conflict_notes,
      })),
    };

    await client.query(
      `update public.data_import_logs
       set status = 'succeeded',
           companies_processed = $1,
           programmes_processed = $2,
           offers_processed = $3,
           coupons_processed = $4,
           metrics_processed = $5,
           report = $6::jsonb,
           completed_at = now()
       where id = $7`,
      [
        companiesCount,
        programmesCount,
        offersCount,
        couponsCount,
        metricsCount,
        JSON.stringify(report),
        logId,
      ]
    );

    await client.query("COMMIT");
    console.log("SEED SUCCEEDED:", JSON.stringify(report, null, 2));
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
  console.error("SEED FAILED:", err);
  process.exit(1);
});
