"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { getDbPool } from "@/lib/db";
import { generateTemporaryPassword, hashPassword } from "@/lib/firm-auth";

function strOrNull(val: FormDataEntryValue | null): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function numOrNull(val: FormDataEntryValue | null): number | null {
  const s = strOrNull(val);
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function boolOrNull(val: FormDataEntryValue | null): boolean | null {
  const s = strOrNull(val);
  if (s === "true") return true;
  if (s === "false") return false;
  return null;
}

export async function upsertCompanyAction(formData: FormData) {
  const admin = await requireAdmin();
  const pool = await getDbPool();

  const id = strOrNull(formData.get("id"));
  const name = strOrNull(formData.get("name"));
  const slug = strOrNull(formData.get("slug"));
  const brandName = strOrNull(formData.get("brand_name")) ?? name;
  const legalEntityName = strOrNull(formData.get("legal_entity_name"));
  const companyDescription = strOrNull(formData.get("company_description"));
  const officialWebsite = strOrNull(formData.get("official_website"));
  const city = strOrNull(formData.get("city"));
  const state = strOrNull(formData.get("state"));
  const cin = strOrNull(formData.get("cin"));
  const gstin = strOrNull(formData.get("gstin"));
  const businessModel =
    strOrNull(formData.get("business_model")) ?? "Simulated trading evaluation";
  const tradingEnvironment =
    strOrNull(formData.get("trading_environment")) ?? "Unknown";
  const verificationStatus =
    strOrNull(formData.get("verification_status")) ?? "Unverified";
  const hasConflict = formData.get("has_conflict") === "on";
  const conflictNotes = strOrNull(formData.get("conflict_notes"));

  if (!name || !slug || !brandName) {
    throw new Error("Name and slug are required.");
  }

  if (id) {
    await pool.query(
      `update public.companies
       set name = $1, slug = $2, brand_name = $3, legal_entity_name = $4,
           company_description = $5, official_website = $6, city = $7, state = $8,
           cin = $9, gstin = $10, business_model = $11, trading_environment = $12,
           verification_status = $13, has_conflict = $14, conflict_notes = $15,
           updated_at = now(),
           last_verified_at = case when $13 = 'Verified' then now() else last_verified_at end
       where id = $16`,
      [
        name,
        slug,
        brandName,
        legalEntityName,
        companyDescription,
        officialWebsite,
        city,
        state,
        cin,
        gstin,
        businessModel,
        tradingEnvironment,
        verificationStatus,
        hasConflict,
        conflictNotes,
        id,
      ]
    );
    await pool.query(
      `insert into public.data_history (entity_type, entity_id, company_id, field_name, new_value, changed_by, change_reason)
       values ('company', $1, $1, 'admin_update', $2::jsonb, $3, 'Updated via /admin')`,
      [id, JSON.stringify({ verificationStatus, hasConflict }), admin.user.email]
    );
  } else {
    const res = await pool.query<{ id: string }>(
      `insert into public.companies (
        name, slug, brand_name, legal_entity_name, company_description,
        official_website, city, state, cin, gstin, business_model,
        trading_environment, verification_status, has_conflict, conflict_notes
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      returning id`,
      [
        name,
        slug,
        brandName,
        legalEntityName,
        companyDescription,
        officialWebsite,
        city,
        state,
        cin,
        gstin,
        businessModel,
        tradingEnvironment,
        verificationStatus,
        hasConflict,
        conflictNotes,
      ]
    );
    await pool.query(
      `insert into public.data_history (entity_type, entity_id, company_id, field_name, new_value, changed_by, change_reason)
       values ('company', $1, $1, 'created', $2::jsonb, $3, 'Created via /admin')`,
      [res.rows[0].id, JSON.stringify({ name, slug }), admin.user.email]
    );
  }

  revalidatePath("/firms");
  revalidatePath(`/firms/${slug}`);
  revalidatePath("/admin");
}

export async function addProgrammeAction(formData: FormData) {
  await requireAdmin();
  const pool = await getDbPool();

  const companyId = strOrNull(formData.get("company_id"));
  const programmeName = strOrNull(formData.get("programme_name"));
  const programmeSlug = strOrNull(formData.get("programme_slug"));
  const programmeType = strOrNull(formData.get("programme_type")) ?? "Other";
  const description = strOrNull(formData.get("description"));
  const profitShareMin = numOrNull(formData.get("profit_share_min"));
  const profitShareMax = numOrNull(formData.get("profit_share_max"));
  const payoutFrequency = strOrNull(formData.get("payout_frequency"));
  const sourceUrl = strOrNull(formData.get("source_url"));

  if (!companyId || !programmeName || !programmeSlug) {
    throw new Error("Company, programme name, and slug are required.");
  }

  await pool.query(
    `insert into public.programmes (
      company_id, programme_name, programme_slug, programme_type, description,
      profit_share_min, profit_share_max, payout_frequency, source_url
    ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    on conflict (company_id, programme_slug) do update set
      programme_name = excluded.programme_name,
      programme_type = excluded.programme_type,
      description = excluded.description,
      profit_share_min = excluded.profit_share_min,
      profit_share_max = excluded.profit_share_max,
      payout_frequency = excluded.payout_frequency,
      source_url = excluded.source_url,
      updated_at = now()`,
    [
      companyId,
      programmeName,
      programmeSlug,
      programmeType,
      description,
      profitShareMin,
      profitShareMax,
      payoutFrequency,
      sourceUrl,
    ]
  );

  revalidatePath("/firms");
  revalidatePath("/admin");
}

export async function updateProgrammeRulesAction(formData: FormData) {
  const admin = await requireAdmin();
  const pool = await getDbPool();

  const programmeId = strOrNull(formData.get("programme_id"));
  if (!programmeId) throw new Error("Programme is required.");

  const dailyDrawdown = numOrNull(formData.get("daily_drawdown_percent"));
  const maxDrawdown = numOrNull(formData.get("maximum_drawdown_percent"));
  const profitTarget = numOrNull(formData.get("profit_target_percent"));
  const minDays = numOrNull(formData.get("minimum_trading_days"));
  const drawdownMethod = strOrNull(formData.get("drawdown_method"));
  const newsAllowed = boolOrNull(formData.get("news_trading_allowed"));
  const overnightAllowed = boolOrNull(formData.get("overnight_trading_allowed"));
  const weekendAllowed = boolOrNull(formData.get("weekend_trading_allowed"));
  const payoutCycleDays = numOrNull(formData.get("payout_cycle_days"));
  const refundPolicy = strOrNull(formData.get("refund_policy"));

  await pool.query(
    `insert into public.programme_rules (
      programme_id, daily_drawdown_percent, maximum_drawdown_percent,
      drawdown_method, profit_target_percent, minimum_trading_days,
      news_trading_allowed, overnight_trading_allowed, weekend_trading_allowed,
      payout_cycle_days, refund_policy, last_verified_at
    ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now())
    on conflict (programme_id) do update set
      daily_drawdown_percent = excluded.daily_drawdown_percent,
      maximum_drawdown_percent = excluded.maximum_drawdown_percent,
      drawdown_method = excluded.drawdown_method,
      profit_target_percent = excluded.profit_target_percent,
      minimum_trading_days = excluded.minimum_trading_days,
      news_trading_allowed = excluded.news_trading_allowed,
      overnight_trading_allowed = excluded.overnight_trading_allowed,
      weekend_trading_allowed = excluded.weekend_trading_allowed,
      payout_cycle_days = excluded.payout_cycle_days,
      refund_policy = excluded.refund_policy,
      last_verified_at = now()`,
    [
      programmeId,
      dailyDrawdown,
      maxDrawdown,
      drawdownMethod,
      profitTarget,
      minDays,
      newsAllowed,
      overnightAllowed,
      weekendAllowed,
      payoutCycleDays,
      refundPolicy,
    ]
  );

  await pool.query(
    `insert into public.data_history (entity_type, entity_id, field_name, new_value, changed_by, change_reason)
     values ('drawdown_rule', $1, 'programme_rules', $2::jsonb, $3, 'Updated via /admin')`,
    [
      programmeId,
      JSON.stringify({ dailyDrawdown, maxDrawdown, profitTarget }),
      admin.user.email,
    ]
  );

  revalidatePath("/firms");
  revalidatePath("/admin");
}

export async function upsertAccountOfferAction(formData: FormData) {
  const admin = await requireAdmin();
  const pool = await getDbPool();

  const programmeId = strOrNull(formData.get("programme_id"));
  const accountSize = numOrNull(formData.get("account_size"));
  const feeAmount = numOrNull(formData.get("fee_amount"));
  const discountedFee = numOrNull(formData.get("discounted_fee"));
  const feeIncludesGst = boolOrNull(formData.get("fee_includes_gst"));
  const sourceUrl = strOrNull(formData.get("source_url"));

  if (!programmeId || !accountSize) {
    throw new Error("Programme and account size are required.");
  }

  const res = await pool.query<{ id: string }>(
    `insert into public.account_offers (
      programme_id, account_size, account_currency, fee_amount, fee_currency,
      fee_includes_gst, original_fee, discounted_fee, active, source_url, last_verified_at
    ) values ($1, $2, 'INR', $3, 'INR', $4, $3, $5, true, $6, now())
    on conflict (programme_id, account_size, account_currency) do update set
      fee_amount = excluded.fee_amount,
      fee_includes_gst = excluded.fee_includes_gst,
      discounted_fee = excluded.discounted_fee,
      source_url = excluded.source_url,
      last_verified_at = now()
    returning id`,
    [programmeId, accountSize, feeAmount, feeIncludesGst, discountedFee, sourceUrl]
  );

  await pool.query(
    `insert into public.data_history (entity_type, entity_id, field_name, new_value, changed_by, change_reason, source_url)
     values ('programme_fee', $1, 'fee_amount', $2::jsonb, $3, 'Upserted via /admin', $4)`,
    [res.rows[0].id, JSON.stringify({ accountSize, feeAmount }), admin.user.email, sourceUrl]
  );

  revalidatePath("/firms");
  revalidatePath("/admin");
}

export async function upsertCouponAction(formData: FormData) {
  const admin = await requireAdmin();
  const pool = await getDbPool();

  const companyId = strOrNull(formData.get("company_id"));
  const couponCode = strOrNull(formData.get("coupon_code"));
  const discountType = strOrNull(formData.get("discount_type")) ?? "percent";
  const discountValue = numOrNull(formData.get("discount_value"));
  const description = strOrNull(formData.get("description"));
  const expiryDate = strOrNull(formData.get("expiry_date"));
  const status = strOrNull(formData.get("status")) ?? "Unverified";
  const officialSourceUrl = strOrNull(formData.get("official_source_url"));

  if (!companyId || !couponCode) {
    throw new Error("Company and coupon code are required.");
  }

  const res = await pool.query<{ id: string }>(
    `insert into public.coupons (
      company_id, coupon_code, discount_type, discount_value, description,
      expiry_date, official_source_url, status, last_verified_at, updated_at
    ) values ($1, $2, $3, $4, $5, $6, $7, $8, now(), now())
    on conflict (company_id, coupon_code) do update set
      discount_type = excluded.discount_type,
      discount_value = excluded.discount_value,
      description = excluded.description,
      expiry_date = excluded.expiry_date,
      official_source_url = excluded.official_source_url,
      status = excluded.status,
      last_verified_at = now(),
      updated_at = now()
    returning id`,
    [
      companyId,
      couponCode,
      discountType,
      discountValue,
      description,
      expiryDate,
      officialSourceUrl,
      status,
    ]
  );

  await pool.query(
    `insert into public.data_history (entity_type, entity_id, company_id, field_name, new_value, changed_by, change_reason, source_url)
     values ('coupon', $1, $2, 'coupon_upsert', $3::jsonb, $4, 'Updated via /admin', $5)`,
    [res.rows[0].id, companyId, JSON.stringify({ couponCode, status }), admin.user.email, officialSourceUrl]
  );

  revalidatePath("/firms");
  revalidatePath("/admin");
}

export async function upsertMetricAction(formData: FormData) {
  await requireAdmin();
  const pool = await getDbPool();

  const companyId = strOrNull(formData.get("company_id"));
  const metricName = strOrNull(formData.get("metric_name")) ?? "other";
  const metricValue = strOrNull(formData.get("metric_value"));
  const metricUnit = strOrNull(formData.get("metric_unit"));
  const attribution =
    strOrNull(formData.get("attribution")) ?? "Company reported";
  const sourceUrl = strOrNull(formData.get("source_url"));

  if (!companyId || !metricValue) {
    throw new Error("Company and metric value are required.");
  }

  await pool.query(
    `insert into public.company_metrics (
      company_id, metric_name, metric_value, metric_unit, attribution,
      verification_status, source_url, last_verified_at
    ) values ($1, $2, $3, $4, $5, 'Information sourced', $6, now())
    on conflict (company_id, metric_name, attribution) do update set
      metric_value = excluded.metric_value,
      metric_unit = excluded.metric_unit,
      source_url = excluded.source_url,
      last_verified_at = now()`,
    [companyId, metricName, metricValue, metricUnit, attribution, sourceUrl]
  );

  revalidatePath("/firms");
  revalidatePath("/admin");
}

export async function addSourceAction(formData: FormData) {
  await requireAdmin();
  const pool = await getDbPool();

  const companyId = strOrNull(formData.get("company_id"));
  const sourceType =
    strOrNull(formData.get("source_type")) ?? "Official website";
  const sourceUrl = strOrNull(formData.get("source_url"));
  const sourceTitle = strOrNull(formData.get("source_title"));
  const contentSummary = strOrNull(formData.get("content_summary"));

  if (!companyId || !sourceUrl) {
    throw new Error("Company and source URL are required.");
  }

  await pool.query(
    `insert into public.company_sources (
      company_id, source_type, source_url, source_title, content_summary
    ) values ($1, $2, $3, $4, $5)
    on conflict (company_id, source_type, source_url) do update set
      source_title = excluded.source_title,
      content_summary = excluded.content_summary,
      extracted_at = now()`,
    [companyId, sourceType, sourceUrl, sourceTitle, contentSummary]
  );

  revalidatePath("/firms");
  revalidatePath("/admin");
}

// ---------- Prop Firm Portal account management (Super Admin only) ----------

async function requireSuperAdminActor(): Promise<string> {
  const admin = await requireAdmin();
  return admin.user.email;
}

export async function adminProvisionFirmAccountAction(
  formData: FormData
): Promise<void> {
  const actor = await requireSuperAdminActor();
  const companyId = strOrNull(formData.get("company_id"));
  if (!companyId) throw new Error("Company is required.");

  const pool = await getDbPool();
  const company = await pool.query<{ id: string; slug: string; name: string }>(
    `select id, slug, name from public.companies where id = $1`,
    [companyId]
  );
  if (!company.rows[0]) throw new Error("Company not found.");

  const existing = await pool.query(
    `select id from public.prop_firm_users where company_id = $1`,
    [companyId]
  );
  if (existing.rowCount && existing.rowCount > 0) {
    throw new Error("This firm already has a portal account.");
  }

  const username = company.rows[0].slug.toLowerCase();
  const tempPassword = generateTemporaryPassword();
  const hash = await hashPassword(tempPassword);
  const inserted = await pool.query<{ id: string }>(
    `insert into public.prop_firm_users
       (company_id, username, password_hash, must_change_password, created_by)
     values ($1, $2, $3, true, $4)
     returning id`,
    [companyId, username, hash, actor]
  );
  await pool.query(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
     values ($1, 'super_admin', $2, 'account_provisioned', 'prop_firm_user', $3, 'Recorded')`,
    [companyId, actor, inserted.rows[0].id]
  );

  revalidatePath("/admin");
}

export async function adminSetFirmAccountActiveAction(
  formData: FormData
): Promise<void> {
  const actor = await requireSuperAdminActor();
  const firmUserId = strOrNull(formData.get("firm_user_id"));
  const active = formData.get("active") === "true";
  if (!firmUserId) throw new Error("Firm account is required.");

  const pool = await getDbPool();
  const updated = await pool.query<{ company_id: string }>(
    `update public.prop_firm_users
     set active = $1, updated_at = now()
     where id = $2
     returning company_id`,
    [active, firmUserId]
  );
  const companyId = updated.rows[0]?.company_id;
  if (!companyId) throw new Error("Firm account not found.");

  if (!active) {
    await pool.query(
      `delete from public.prop_firm_sessions where firm_user_id = $1`,
      [firmUserId]
    );
  }

  await pool.query(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
     values ($1, 'super_admin', $2, $3, 'prop_firm_user', $4, 'Recorded')`,
    [
      companyId,
      actor,
      active ? "account_enabled" : "account_disabled",
      firmUserId,
    ]
  );
  revalidatePath("/admin");
}

export async function adminResetFirmPasswordAction(
  formData: FormData
): Promise<void> {
  const actor = await requireSuperAdminActor();
  const firmUserId = strOrNull(formData.get("firm_user_id"));
  if (!firmUserId) throw new Error("Firm account is required.");

  const pool = await getDbPool();
  const tempPassword = generateTemporaryPassword();
  const hash = await hashPassword(tempPassword);
  const updated = await pool.query<{ company_id: string }>(
    `update public.prop_firm_users
     set password_hash = $1, must_change_password = true,
         failed_login_count = 0, locked_until = null, updated_at = now()
     where id = $2
     returning company_id`,
    [hash, firmUserId]
  );
  const companyId = updated.rows[0]?.company_id;
  if (!companyId) throw new Error("Firm account not found.");

  await pool.query(
    `delete from public.prop_firm_sessions where firm_user_id = $1`,
    [firmUserId]
  );
  await pool.query(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
     values ($1, 'super_admin', $2, 'password_reset', 'prop_firm_user', $3, 'Recorded')`,
    [companyId, actor, firmUserId]
  );

  revalidatePath("/admin");
}

export async function adminUnlockFirmAccountAction(
  formData: FormData
): Promise<void> {
  const actor = await requireSuperAdminActor();
  const firmUserId = strOrNull(formData.get("firm_user_id"));
  if (!firmUserId) throw new Error("Firm account is required.");

  const pool = await getDbPool();
  const updated = await pool.query<{ company_id: string }>(
    `update public.prop_firm_users
     set failed_login_count = 0, locked_until = null, updated_at = now()
     where id = $1
     returning company_id`,
    [firmUserId]
  );
  const companyId = updated.rows[0]?.company_id;
  if (!companyId) throw new Error("Firm account not found.");

  await pool.query(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
     values ($1, 'super_admin', $2, 'account_unlocked', 'prop_firm_user', $3, 'Recorded')`,
    [companyId, actor, firmUserId]
  );
  revalidatePath("/admin");
}

export async function adminCreateFirmAccountAction(
  formData: FormData
): Promise<void> {
  const actor = await requireSuperAdminActor();
  const companyId = strOrNull(formData.get("company_id"));
  const username = strOrNull(formData.get("username"))?.toLowerCase() ?? "";
  if (!companyId || !/^[a-z0-9][a-z0-9_-]{2,49}$/.test(username)) {
    throw new Error("Select a company and provide a valid username.");
  }

  const pool = await getDbPool();
  const tempPassword = generateTemporaryPassword();
  const hash = await hashPassword(tempPassword);
  try {
    const inserted = await pool.query<{ id: string }>(
      `insert into public.prop_firm_users
         (company_id, username, password_hash, must_change_password, created_by)
       values ($1, $2, $3, true, $4)
       returning id`,
      [companyId, username, hash, actor]
    );
    await pool.query(
      `insert into public.firm_audit_logs
         (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
       values ($1, 'super_admin', $2, 'account_provisioned', 'prop_firm_user', $3, 'Recorded')`,
      [companyId, actor, inserted.rows[0].id]
    );
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      throw new Error("A firm account already exists for this company or username.");
    }
    throw err;
  }
  revalidatePath("/admin");
}
