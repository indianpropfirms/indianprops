import "server-only";
import { getDbPool } from "@/lib/db";
import { isUuid } from "@/lib/portal-validation";

export type ChangeRequestRow = {
  id: string;
  company_id: string;
  entity_type: string;
  entity_id: string | null;
  action: string;
  payload: Record<string, unknown>;
  previous_value: Record<string, unknown> | null;
  status: string;
};

const COMPANY_COLUMNS = [
  "name",
  "brand_name",
  "legal_entity_name",
  "company_description",
  "official_website",
  "logo_url",
  "city",
  "state",
  "registered_address",
  "cin",
  "gstin",
  "founded_year",
  "business_model",
  "trading_environment",
] as const;

const DETAILS_COLUMNS = [
  "short_description",
  "operating_countries",
  "payment_methods",
  "supported_platforms",
  "support_availability",
  "minimum_age",
  "restricted_countries",
  "terms_url",
  "refund_policy",
  "general_faq",
  "contact_email",
  "contact_phone",
  "social_links",
] as const;

const CONTACT_COLUMNS = [
  "contact_type",
  "contact_value",
  "label",
  "source_url",
] as const;

const PROGRAMME_COLUMNS = [
  "programme_name",
  "programme_slug",
  "programme_type",
  "description",
  "evaluation_type",
  "profit_share_min",
  "profit_share_max",
  "payout_frequency",
  "payout_method",
  "refundable_fee",
  "active",
  "source_url",
] as const;

const OFFER_COLUMNS = [
  "programme_id",
  "account_size",
  "fee_amount",
  "original_fee",
  "discounted_fee",
  "fee_includes_gst",
  "active",
  "source_url",
] as const;

const PHASE_COLUMNS = [
  "programme_id",
  "phase_number",
  "phase_name",
  "profit_target",
  "profit_target_type",
  "max_daily_drawdown",
  "max_total_drawdown",
  "drawdown_type",
  "min_trading_days",
  "max_trading_days",
  "time_limit_days",
  "consistency_rule",
  "notes",
] as const;

const RULES_COLUMNS = [
  "programme_id",
  "daily_drawdown_percent",
  "maximum_drawdown_percent",
  "drawdown_method",
  "profit_target_percent",
  "minimum_trading_days",
  "maximum_trading_days",
  "news_trading_allowed",
  "overnight_trading_allowed",
  "weekend_trading_allowed",
  "algo_trading_allowed",
  "copy_trading_allowed",
  "ea_trading_allowed",
  "hedging_allowed",
  "stop_loss_required",
  "maximum_open_positions",
  "payout_cycle_days",
  "payout_processing_days",
  "minimum_payout",
  "payout_currency",
  "profit_split",
  "refund_policy",
  "additional_rules",
  "source_url",
] as const;

const METRIC_COLUMNS = [
  "metric_name",
  "metric_value",
  "metric_unit",
  "attribution",
  "source_url",
] as const;

type ColumnList = readonly string[];

function pickColumns(
  payload: Record<string, unknown>,
  allowed: ColumnList
): { keys: string[]; values: unknown[] } {
  const keys = allowed.filter(
    (col) => payload[col] !== undefined && payload[col] !== null
  );
  return { keys: [...keys], values: keys.map((k) => payload[k]) };
}

function buildUpdateSql(
  table: string,
  keys: string[],
  whereClause: string,
  includeUpdatedAt = true
): string {
  const sets = keys.map((k, i) => `${k} = $${i + 1}`);
  if (includeUpdatedAt) sets.push("updated_at = now()");
  return `update ${table} set ${sets.join(", ")} where ${whereClause}`;
}

function buildInsertSql(
  table: string,
  keys: string[],
  returning = "id"
): string {
  const cols = [...keys];
  const placeholders = cols.map((_, i) => `$${i + 1}`);
  return `insert into ${table} (${cols.join(", ")}) values (${placeholders.join(", ")}) returning ${returning}`;
}

function assertUuid(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !isUuid(value)) {
    throw new Error(`Invalid ${label} reference.`);
  }
}

/**
 * Applies an approved change request to the live tables.
 * All statements are parameterised and ownership is anchored to request.company_id.
 */
export async function applyChangeRequest(
  request: ChangeRequestRow,
  reviewer: string
): Promise<void> {
  const pool = await getDbPool();
  const client = await pool.connect();
  const companyId = request.company_id;
  const payload = request.payload ?? {};

  try {
    await client.query("begin");

    switch (request.entity_type) {
      case "company": {
        const company = (payload.company ?? {}) as Record<string, unknown>;
        const details = (payload.details ?? {}) as Record<string, unknown>;

        const companyCols = pickColumns(company, COMPANY_COLUMNS);
        if (companyCols.keys.length > 0) {
          // Verify slug uniqueness is enforced by DB; ownership anchored to company_id.
          await client.query(
            buildUpdateSql("public.companies", companyCols.keys, "id = $" + (companyCols.keys.length + 1)),
            [...companyCols.values, companyId]
          );
        }

        const detailCols = pickColumns(details, DETAILS_COLUMNS);
        if (detailCols.keys.length > 0) {
          const baseIndex = detailCols.keys.length + 1;
          const updateSets = detailCols.keys.map(
            (k, i) => `${k} = excluded.${k}`
          );
          await client.query(
            `insert into public.firm_profile_details (company_id, ${detailCols.keys.join(", ")})
             values ($${baseIndex}, ${detailCols.keys
               .map((_, i) => `$${i + 1}`)
               .join(", ")})
             on conflict (company_id) do update set ${updateSets.join(", ")}, updated_at = now()`,
            [...detailCols.values, companyId]
          );
        }
        break;
      }

      case "company_contact": {
        if (request.action === "delete") {
          assertUuid(request.entity_id, "contact");
          await client.query(
            `delete from public.company_contacts where id = $1 and company_id = $2`,
            [request.entity_id, companyId]
          );
        } else {
          const cols = pickColumns(payload, CONTACT_COLUMNS);
          if (cols.keys.length === 0) throw new Error("Empty contact payload.");
          if (isUuid(request.entity_id)) {
            await client.query(
              buildUpdateSql(
                "public.company_contacts",
                cols.keys,
                `id = $${cols.keys.length + 1} and company_id = $${cols.keys.length + 2}`,
                false
              ),
              [...cols.values, request.entity_id, companyId]
            );
          } else {
            await client.query(
              buildInsertSql("public.company_contacts", [
                ...cols.keys,
                "company_id",
              ]),
              [...cols.values, companyId]
            );
          }
        }
        break;
      }

      case "programme": {
        if (request.action === "delete") {
          assertUuid(request.entity_id, "programme");
          await client.query(
            `delete from public.programmes where id = $1 and company_id = $2`,
            [request.entity_id, companyId]
          );
        } else if (isUuid(request.entity_id)) {
          const cols = pickColumns(payload, PROGRAMME_COLUMNS);
          if (cols.keys.length === 0) throw new Error("Empty programme payload.");
          await client.query(
            buildUpdateSql(
              "public.programmes",
              cols.keys,
              `id = $${cols.keys.length + 1} and company_id = $${cols.keys.length + 2}`
            ),
            [...cols.values, request.entity_id, companyId]
          );
        } else {
          const cols = pickColumns(payload, PROGRAMME_COLUMNS);
          await client.query(
            buildInsertSql("public.programmes", [
              "company_id",
              ...cols.keys,
            ]),
            [companyId, ...cols.values]
          );
        }
        break;
      }

      case "account_offer": {
        if (request.action === "delete") {
          assertUuid(request.entity_id, "offer");
          await client.query(
            `delete from public.account_offers o
             using public.programmes p
             where o.id = $1 and o.programme_id = p.id and p.company_id = $2`,
            [request.entity_id, companyId]
          );
        } else {
          const programmeId = payload.programme_id;
          assertUuid(programmeId, "programme");
          const owned = await client.query(
            `select 1 from public.programmes where id = $1 and company_id = $2`,
            [programmeId, companyId]
          );
          if (owned.rowCount === 0) {
            throw new Error("Programme does not belong to this firm.");
          }
          const cols = pickColumns(payload, OFFER_COLUMNS);
          if (isUuid(request.entity_id)) {
            if (cols.keys.length === 0) throw new Error("Empty offer payload.");
            const sets = cols.keys.map(
              (k, i) => `o.${k} = $${i + 1}`
            );
            sets.push("o.last_verified_at = now()");
            await client.query(
              `update public.account_offers o
               set ${sets.join(", ")}
               from public.programmes p
               where o.programme_id = p.id
                 and o.id = $${cols.keys.length + 1}
                 and p.company_id = $${cols.keys.length + 2}`,
              [...cols.values, request.entity_id, companyId]
            );
          } else {
            await client.query(
              buildInsertSql("public.account_offers", [
                ...cols.keys,
                "account_currency",
                "fee_currency",
              ]),
              [...cols.values, "INR", "INR"]
            );
          }
        }
        break;
      }

      case "challenge_phase": {
        if (request.action === "delete") {
          assertUuid(request.entity_id, "phase");
          await client.query(
            `delete from public.challenge_phases ph
             using public.programmes p
             where ph.id = $1 and ph.programme_id = p.id and p.company_id = $2`,
            [request.entity_id, companyId]
          );
        } else {
          const programmeId = payload.programme_id;
          assertUuid(programmeId, "programme");
          const owned = await client.query(
            `select 1 from public.programmes where id = $1 and company_id = $2`,
            [programmeId, companyId]
          );
          if (owned.rowCount === 0) {
            throw new Error("Programme does not belong to this firm.");
          }
          const cols = pickColumns(payload, PHASE_COLUMNS);
          if (isUuid(request.entity_id)) {
            if (cols.keys.length === 0) throw new Error("Empty phase payload.");
            const sets = cols.keys.map(
              (k, i) => `ph.${k} = $${i + 1}`
            );
            await client.query(
              `update public.challenge_phases ph
               set ${sets.join(", ")}
               from public.programmes p
               where ph.programme_id = p.id
                 and ph.id = $${cols.keys.length + 1}
                 and p.company_id = $${cols.keys.length + 2}`,
              [...cols.values, request.entity_id, companyId]
            );
          } else {
            await client.query(
              buildInsertSql("public.challenge_phases", cols.keys),
              cols.values
            );
          }
        }
        break;
      }

      case "programme_rules": {
        const programmeId = payload.programme_id;
        assertUuid(programmeId, "programme");
        const owned = await client.query(
          `select 1 from public.programmes where id = $1 and company_id = $2`,
          [programmeId, companyId]
        );
        if (owned.rowCount === 0) {
          throw new Error("Programme does not belong to this firm.");
        }
        const cols = pickColumns(payload, RULES_COLUMNS);
        if (cols.keys.length === 0) throw new Error("Empty rules payload.");
        const updateSets = cols.keys.map((k, i) => `${k} = excluded.${k}`);
        await client.query(
          `insert into public.programme_rules (${cols.keys.join(", ")})
           values (${cols.keys.map((_, i) => `$${i + 1}`).join(", ")})
           on conflict (programme_id) do update set ${updateSets.join(", ")}, last_verified_at = now()`,
          cols.values
        );
        break;
      }

      case "company_metric": {
        const cols = pickColumns(payload, METRIC_COLUMNS);
        const attribution = (payload.attribution as string) ?? "Firm-reported";
        if (!cols.keys.includes("metric_name") || !cols.keys.includes("metric_value")) {
          throw new Error("Metric name and value are required.");
        }
        const updateSets = cols.keys
          .filter((k) => k !== "metric_name" && k !== "attribution")
          .map((k, i) => `${k} = excluded.${k}`);
        await client.query(
          `insert into public.company_metrics (company_id, ${cols.keys.join(", ")})
           values ($${cols.keys.length + 1}, ${cols.keys
             .map((_, i) => `$${i + 1}`)
             .join(", ")})
           on conflict (company_id, metric_name, attribution) do update set
             ${updateSets.join(", ")}, last_verified_at = now()`,
          [...cols.values, companyId, attribution]
        );
        break;
      }

      default:
        throw new Error(`Unsupported entity type: ${request.entity_type}`);
    }

    await client.query(
      `update public.firm_change_requests
       set status = 'Approved', reviewed_by = $1, review_notes = $2,
           reviewed_at = now(), updated_at = now()
       where id = $3 and company_id = $4 and status = 'Pending'`,
      [reviewer, null, request.id, companyId]
    );

    await client.query(
      `insert into public.firm_audit_logs
         (company_id, actor_type, actor_label, action, entity_type, entity_id,
          previous_value, new_value, status, reviewer)
       values ($1, 'super_admin', $2, 'change_approved', $3, $4,
               $5::jsonb, $6::jsonb, 'Approved', $2)`,
      [
        companyId,
        reviewer,
        request.entity_type,
        request.entity_id,
        request.previous_value ? JSON.stringify(request.previous_value) : null,
        JSON.stringify(payload),
      ]
    );

    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}
