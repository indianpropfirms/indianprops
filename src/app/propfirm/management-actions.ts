"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireFirmDashboardSession, type FirmSession } from "@/lib/firm-auth";
import { queryDb } from "@/lib/db";
import {
  bool,
  int,
  num,
  safeUrl,
  str,
} from "@/lib/portal-validation";

export type ManagementActionState = {
  status: "idle" | "success" | "error";
  message: string | null;
};

async function requireFirmActionSession(): Promise<FirmSession> {
  const session = await requireFirmDashboardSession();
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        throw new Error("Cross-origin request rejected.");
      }
    } catch {
      throw new Error("Cross-origin request rejected.");
    }
  }
  return session;
}

/**
 * Records an audit entry for every firm-initiated change.
 * No approval layer: changes apply directly to live tables.
 */
async function auditLog(
  session: FirmSession,
  action: string,
  entityType: string,
  entityId: string | null,
  previousValue: Record<string, unknown> | null,
  newValue: Record<string, unknown>
): Promise<void> {
  await queryDb(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id,
        previous_value, new_value, status)
     values ($1, 'firm_admin', $2, $3, $4, $5, $6::jsonb, $7::jsonb, 'Applied')`,
    [
      session.companyId,
      session.username,
      action,
      entityType,
      entityId,
      previousValue ? JSON.stringify(previousValue) : null,
      JSON.stringify(newValue),
    ]
  );
}

function successful(message: string): ManagementActionState {
  return { status: "success", message };
}

// ---------- Firm profile (directly updates companies + firm_profile_details) ----------

export async function submitProfileChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();

    const companyPayload: Record<string, unknown> = {};
    const detailsPayload: Record<string, unknown> = {};

    for (const field of [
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
    ]) {
      const val = str(formData.get(field), 500);
      if (val !== null) {
        companyPayload[field] =
          field === "official_website" || field === "logo_url"
            ? (safeUrl(val) ?? val)
            : val;
      }
    }
    const foundedYear = int(formData.get("founded_year"));
    if (foundedYear !== null && foundedYear >= 1900 && foundedYear <= 2100) {
      companyPayload.founded_year = foundedYear;
    }
    const businessModel = str(formData.get("business_model"), 100);
    if (businessModel) companyPayload.business_model = businessModel;
    const environment = str(formData.get("trading_environment"), 40);
    if (environment) companyPayload.trading_environment = environment;

    for (const field of [
      "short_description",
      "operating_countries",
      "payment_methods",
      "supported_platforms",
      "support_availability",
      "restricted_countries",
      "terms_url",
      "refund_policy",
      "general_faq",
      "contact_email",
      "contact_phone",
    ]) {
      const val = str(
        formData.get(field),
        field === "general_faq" || field === "refund_policy" ? 10000 : 2000
      );
      if (val !== null) {
        detailsPayload[field] = field === "terms_url" ? (safeUrl(val) ?? val) : val;
      }
    }
    const minimumAge = int(formData.get("minimum_age"));
    if (minimumAge !== null && minimumAge >= 12 && minimumAge <= 100) {
      detailsPayload.minimum_age = minimumAge;
    }

    const socialRaw = str(formData.get("social_links_json"), 4000);
    if (socialRaw) {
      try {
        const parsed = JSON.parse(socialRaw) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const cleaned: Record<string, string> = {};
          for (const [key, value] of Object.entries(parsed)) {
            if (
              typeof value === "string" &&
              /^[a-z]{2,20}$/.test(key) &&
              value.trim()
            ) {
              cleaned[key] = safeUrl(value.trim()) ?? value.trim().slice(0, 300);
            }
          }
          if (Object.keys(cleaned).length > 0) {
            detailsPayload.social_links = cleaned;
          }
        }
      } catch {
        return {
          status: "error",
          message: "Invalid social links format.",
        };
      }
    }

    if (Object.keys(companyPayload).length > 0) {
      const keys = Object.keys(companyPayload);
      const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
      await queryDb(
        `update public.companies set ${sets}, updated_at = now() where id = $${
          keys.length + 1
        }`,
        [...Object.values(companyPayload), session.companyId]
      );
    }

    if (Object.keys(detailsPayload).length > 0) {
      const keys = Object.keys(detailsPayload);
      const sets = keys.map((k, i) => `${k} = excluded.${k}`).join(", ");
      await queryDb(
        `insert into public.firm_profile_details (company_id, ${keys.join(", ")})
         values ($${keys.length + 1}, ${keys.map((_, i) => `$${i + 1}`).join(", ")})
         on conflict (company_id) do update set ${sets}, updated_at = now()`,
        [...Object.values(detailsPayload), session.companyId]
      );
    }

    if (
      Object.keys(companyPayload).length === 0 &&
      Object.keys(detailsPayload).length === 0
    ) {
      return {
        status: "error",
        message: "No changes entered. Leave a field blank to keep its current value.",
      };
    }

    await auditLog(
      session,
      "profile_update",
      "company",
      session.companyId,
      null,
      { company: companyPayload, details: detailsPayload }
    );
    revalidatePath("/propfirm/profile");
    revalidatePath(`/firms/${session.slug}`);
    return successful("Profile updated and published to your public page.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not update profile.",
    };
  }
}

// ---------- Contacts (directly updates company_contacts) ----------

export async function submitContactChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const contactId = str(formData.get("contact_id"), 50);
    const action = formData.get("delete") === "true" ? "delete" : "upsert";

    if (action === "delete") {
      if (!contactId) throw new Error("Select a contact to remove.");
      const previous = await queryDb<Record<string, unknown>>(
        `select * from public.company_contacts where id = $1 and company_id = $2`,
        [contactId, session.companyId]
      );
      await queryDb(
        `delete from public.company_contacts where id = $1 and company_id = $2`,
        [contactId, session.companyId]
      );
      await auditLog(
        session,
        "contact_delete",
        "company_contact",
        contactId,
        previous[0] ?? null,
        {}
      );
      revalidatePath("/propfirm/profile");
      return successful("Contact removed.");
    }

    const contactType = str(formData.get("contact_type"), 40);
    const contactValue = str(formData.get("contact_value"), 500);
    if (!contactType || !contactValue) {
      throw new Error("Contact type and value are required.");
    }

    const previous = contactId
      ? (
          await queryDb<Record<string, unknown>>(
            `select * from public.company_contacts where id = $1 and company_id = $2`,
            [contactId, session.companyId]
          )
        )[0] ?? null
      : null;

    if (contactId) {
      await queryDb(
        `update public.company_contacts
         set contact_type = $1, contact_value = $2, label = $3, source_url = $4
         where id = $5 and company_id = $6`,
        [
          contactType,
          contactValue,
          str(formData.get("label"), 120),
          safeUrl(str(formData.get("source_url"), 500)),
          contactId,
          session.companyId,
        ]
      );
    } else {
      await queryDb(
        `insert into public.company_contacts
           (company_id, contact_type, contact_value, label, source_url)
         values ($1, $2, $3, $4, $5)`,
        [
          session.companyId,
          contactType,
          contactValue,
          str(formData.get("label"), 120),
          safeUrl(str(formData.get("source_url"), 500)),
        ]
      );
    }

    await auditLog(
      session,
      `contact_${action}`,
      "company_contact",
      contactId ?? null,
      previous,
      {
        contact_type: contactType,
        contact_value: contactValue,
        label: str(formData.get("label"), 120),
        source_url: safeUrl(str(formData.get("source_url"), 500)),
      }
    );
    revalidatePath("/propfirm/profile");
    return successful("Contact saved.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save contact.",
    };
  }
}

// ---------- Programmes (directly updates programmes) ----------

export async function submitProgrammeChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const programmeId = str(formData.get("programme_id"), 50);
    const action =
      formData.get("delete") === "true"
        ? "delete"
        : programmeId
          ? "update"
          : "create";

    if (action === "delete") {
      if (!programmeId) throw new Error("Select a programme to remove.");
      const previous = await queryDb<Record<string, unknown>>(
        `select * from public.programmes where id = $1 and company_id = $2`,
        [programmeId, session.companyId]
      );
      await queryDb(
        `delete from public.programmes where id = $1 and company_id = $2`,
        [programmeId, session.companyId]
      );
      await auditLog(
        session,
        "programme_delete",
        "programme",
        programmeId,
        previous[0] ?? null,
        {}
      );
      revalidatePath("/propfirm/programmes");
      return successful("Programme removed.");
    }

    const previous = programmeId
      ? (
          await queryDb<Record<string, unknown>>(
            `select * from public.programmes where id = $1 and company_id = $2`,
            [programmeId, session.companyId]
          )
        )[0] ?? null
      : null;

    const payload: Record<string, unknown> = {};
    if (action === "create") {
      const name = str(formData.get("programme_name"), 150);
      const ptype = str(formData.get("programme_type"), 60);
      const slug = str(formData.get("programme_slug"), 120);
      if (!name || !ptype || !slug) {
        throw new Error("Programme name, type and slug are required.");
      }
      payload.programme_name = name;
      payload.programme_type = ptype;
      payload.programme_slug = slug.toLowerCase().replace(/[^a-z0-9-]/g, "-");
      payload.description = str(formData.get("description"), 3000);
      payload.evaluation_type = str(formData.get("evaluation_type"), 80);
      payload.profit_share_min = num(formData.get("profit_share_min"));
      payload.profit_share_max = num(formData.get("profit_share_max"));
      payload.payout_frequency = str(formData.get("payout_frequency"), 100);
      payload.payout_method = str(formData.get("payout_method"), 100);
      payload.refundable_fee = bool(formData.get("refundable_fee"));
      payload.active = bool(formData.get("active")) ?? true;
      payload.source_url = safeUrl(str(formData.get("source_url"), 500));

      await queryDb(
        `insert into public.programmes
           (company_id, programme_name, programme_slug, programme_type,
            description, evaluation_type, profit_share_min, profit_share_max,
            payout_frequency, payout_method, refundable_fee, active, source_url)
         values ($1, $2, $3, $4, $5, $6, $7::float8, $8::float8, $9, $10, $11, $12, $13)`,
        [
          session.companyId,
          payload.programme_name,
          payload.programme_slug,
          payload.programme_type,
          payload.description,
          payload.evaluation_type,
          payload.profit_share_min,
          payload.profit_share_max,
          payload.payout_frequency,
          payload.payout_method,
          payload.refundable_fee,
          payload.active,
          payload.source_url,
        ]
      );
    } else {
      for (const field of [
        "programme_name",
        "programme_slug",
        "programme_type",
        "description",
        "evaluation_type",
        "payout_frequency",
        "payout_method",
        "source_url",
      ]) {
        const val = str(formData.get(field), field === "description" ? 3000 : 300);
        if (val !== null) {
          payload[field] =
            field === "source_url" ? (safeUrl(val) ?? val) : val;
        }
      }
      for (const field of ["profit_share_min", "profit_share_max"]) {
        const val = num(formData.get(field));
        if (val !== null) payload[field] = val;
      }
      const refundable = bool(formData.get("refundable_fee"));
      if (refundable !== null) payload.refundable_fee = refundable;
      const active = bool(formData.get("active"));
      if (active !== null) payload.active = active;

      const keys = Object.keys(payload);
      if (keys.length > 0) {
        const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
        await queryDb(
          `update public.programmes set ${sets}, updated_at = now() where id = $${
            keys.length + 1
          } and company_id = ${keys.length + 2}`,
          [...Object.values(payload), programmeId, session.companyId]
        );
      }
    }

    await auditLog(
      session,
      `programme_${action}`,
      "programme",
      programmeId ?? null,
      previous,
      payload
    );
    revalidatePath("/propfirm/programmes");
    revalidatePath("/propfirm/pricing");
    return successful(
      `Programme ${action === "create" ? "created" : "updated"} and published.`
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save programme.",
    };
  }
}

// ---------- Account offers / pricing (directly updates account_offers) ----------

export async function submitOfferChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const offerId = str(formData.get("offer_id"), 50);
    const programmeId = str(formData.get("programme_id"), 50);
    if (!programmeId) throw new Error("Select a programme.");
    // Verify programme belongs to this firm
    const owned = await queryDb<{ id: string }>(
      `select id from public.programmes where id = $1 and company_id = $2`,
      [programmeId, session.companyId]
    );
    if (owned.length === 0) throw new Error("Programme not found for your firm.");

    const action =
      formData.get("delete") === "true"
        ? "delete"
        : offerId
          ? "update"
          : "create";

    if (action === "delete") {
      if (!offerId) throw new Error("Select an offer to remove.");
      const previous = await queryDb<Record<string, unknown>>(
        `select o.* from public.account_offers o
         join public.programmes p on p.id = o.programme_id
         where o.id = $1 and p.company_id = $2`,
        [offerId, session.companyId]
      );
      await queryDb(
        `delete from public.account_offers o
         using public.programmes p
         where o.id = $1 and o.programme_id = p.id and p.company_id = $2`,
        [offerId, session.companyId]
      );
      await auditLog(
        session,
        "offer_delete",
        "account_offer",
        offerId,
        previous[0] ?? null,
        {}
      );
      revalidatePath("/propfirm/pricing");
      return successful("Account size removed.");
    }

    const previous = offerId
      ? (
          await queryDb<Record<string, unknown>>(
            `select o.* from public.account_offers o
             join public.programmes p on p.id = o.programme_id
             where o.id = $1 and p.company_id = $2`,
            [offerId, session.companyId]
          )
        )[0] ?? null
      : null;

    const payload: Record<string, unknown> = { programme_id: programmeId };
    const accountSize = num(formData.get("account_size"));
    const feeAmount = num(formData.get("fee_amount"));
    if (action === "create" && (accountSize === null || accountSize <= 0)) {
      throw new Error("A positive account size is required.");
    }
    if (accountSize !== null) payload.account_size = accountSize;
    if (feeAmount !== null) payload.fee_amount = feeAmount;
    for (const field of ["original_fee", "discounted_fee"]) {
      const val = num(formData.get(field));
      if (val !== null) payload[field] = val;
    }
    const gst = bool(formData.get("fee_includes_gst"));
    if (gst !== null) payload.fee_includes_gst = gst;
    const active = bool(formData.get("active"));
    if (active !== null) payload.active = active;
    const sourceUrl = str(formData.get("source_url"), 500);
    if (sourceUrl) payload.source_url = safeUrl(sourceUrl) ?? sourceUrl;

    if (action === "create") {
      await queryDb(
        `insert into public.account_offers
           (programme_id, account_size, account_currency, fee_amount,
            fee_currency, fee_includes_gst, active, source_url)
         values ($1, $2::float8, 'INR', $3::float8, 'INR', $4, $5, $6)`,
        [
          programmeId,
          payload.account_size,
          payload.fee_amount,
          payload.fee_includes_gst ?? false,
          payload.active ?? true,
          payload.source_url,
        ]
      );
    } else {
      const keys = Object.keys(payload).filter((k) => k !== "programme_id");
      if (keys.length > 0) {
        const sets = keys.map((k, i) => `o.${k} = $${i + 1}`).join(", ");
        await queryDb(
          `update public.account_offers o set ${sets}, updated_at = now()
           from public.programmes p
           where o.programme_id = p.id
             and o.id = $${keys.length + 1}
             and p.company_id = $${keys.length + 2}`,
          [
            ...keys.map((k) => payload[k]),
            offerId,
            session.companyId,
          ]
        );
      }
    }

    await auditLog(
      session,
      `offer_${action}`,
      "account_offer",
      offerId ?? null,
      previous,
      payload
    );
    revalidatePath("/propfirm/pricing");
    return successful("Pricing updated and published.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save pricing.",
    };
  }
}

// ---------- Challenge phases (directly updates challenge_phases) ----------

export async function submitPhaseChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const phaseId = str(formData.get("phase_id"), 50);
    const programmeId = str(formData.get("programme_id"), 50);
    if (!programmeId) throw new Error("Select a programme.");
    const owned = await queryDb<{ id: string }>(
      `select id from public.programmes where id = $1 and company_id = $2`,
      [programmeId, session.companyId]
    );
    if (owned.length === 0) throw new Error("Programme not found for your firm.");

    const action =
      formData.get("delete") === "true"
        ? "delete"
        : phaseId
          ? "update"
          : "create";

    if (action === "delete") {
      if (!phaseId) throw new Error("Select a phase to remove.");
      const previous = await queryDb<Record<string, unknown>>(
        `select ph.* from public.challenge_phases ph
         join public.programmes p on p.id = ph.programme_id
         where ph.id = $1 and p.company_id = $2`,
        [phaseId, session.companyId]
      );
      await queryDb(
        `delete from public.challenge_phases ph
         using public.programmes p
         where ph.id = $1 and ph.programme_id = p.id and p.company_id = $2`,
        [phaseId, session.companyId]
      );
      await auditLog(
        session,
        "phase_delete",
        "challenge_phase",
        phaseId,
        previous[0] ?? null,
        {}
      );
      revalidatePath("/propfirm/programmes");
      return successful("Phase removed.");
    }

    const previous = phaseId
      ? (
          await queryDb<Record<string, unknown>>(
            `select ph.* from public.challenge_phases ph
             join public.programmes p on p.id = ph.programme_id
             where ph.id = $1 and p.company_id = $2`,
            [phaseId, session.companyId]
          )
        )[0] ?? null
      : null;

    const payload: Record<string, unknown> = { programme_id: programmeId };
    const phaseNumber = int(formData.get("phase_number"));
    const phaseName = str(formData.get("phase_name"), 100);
    if (action === "create" && (phaseNumber === null || !phaseName)) {
      throw new Error("Phase number and name are required.");
    }
    if (phaseNumber !== null) payload.phase_number = phaseNumber;
    if (phaseName) payload.phase_name = phaseName;
    for (const field of [
      "profit_target",
      "max_daily_drawdown",
      "max_total_drawdown",
    ]) {
      const val = num(formData.get(field));
      if (val !== null) payload[field] = val;
    }
    for (const field of [
      "min_trading_days",
      "max_trading_days",
      "time_limit_days",
    ]) {
      const val = int(formData.get(field));
      if (val !== null) payload[field] = val;
    }
    for (const field of [
      "profit_target_type",
      "drawdown_type",
      "consistency_rule",
      "notes",
    ]) {
      const val = str(formData.get(field), 2000);
      if (val !== null) payload[field] = val;
    }

    if (action === "create") {
      await queryDb(
        `insert into public.challenge_phases
           (programme_id, phase_number, phase_name, profit_target,
            profit_target_type, max_daily_drawdown, max_total_drawdown,
            drawdown_type, min_trading_days, max_trading_days, time_limit_days,
            consistency_rule, notes)
         values ($1, $2, $3, $4::float8, $5, $6::float8, $7::float8, $8, $9,
                 $10, $11, $12, $13)`,
        [
          programmeId,
          payload.phase_number,
          payload.phase_name,
          payload.profit_target,
          payload.profit_target_type,
          payload.max_daily_drawdown,
          payload.max_total_drawdown,
          payload.drawdown_type,
          payload.min_trading_days,
          payload.max_trading_days,
          payload.time_limit_days,
          payload.consistency_rule,
          payload.notes,
        ]
      );
    } else {
      const keys = Object.keys(payload).filter((k) => k !== "programme_id");
      if (keys.length > 0) {
        const sets = keys.map((k, i) => `ph.${k} = $${i + 1}`).join(", ");
        await queryDb(
          `update public.challenge_phases ph set ${sets}
           from public.programmes p
           where ph.programme_id = p.id
             and ph.id = $${keys.length + 1}
             and p.company_id = $${keys.length + 2}`,
          [...keys.map((k) => payload[k]), phaseId, session.companyId]
        );
      }
    }

    await auditLog(
      session,
      `phase_${action}`,
      "challenge_phase",
      phaseId ?? null,
      previous,
      payload
    );
    revalidatePath("/propfirm/programmes");
    return successful("Challenge phase saved.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save phase.",
    };
  }
}

// ---------- Trading rules (directly updates programme_rules) ----------

export async function submitRulesChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const rulesId = str(formData.get("rules_id"), 50);
    const programmeId = str(formData.get("programme_id"), 50);
    if (!programmeId) throw new Error("Select a programme.");
    const owned = await queryDb<{ id: string }>(
      `select id from public.programmes where id = $1 and company_id = $2`,
      [programmeId, session.companyId]
    );
    if (owned.length === 0) throw new Error("Programme not found for your firm.");

    const payload: Record<string, unknown> = { programme_id: programmeId };
    for (const field of [
      "daily_drawdown_percent",
      "maximum_drawdown_percent",
      "profit_target_percent",
      "minimum_payout",
    ]) {
      const val = num(formData.get(field));
      if (val !== null) payload[field] = val;
    }
    for (const field of [
      "minimum_trading_days",
      "maximum_trading_days",
      "maximum_open_positions",
      "payout_cycle_days",
      "payout_processing_days",
    ]) {
      const val = int(formData.get(field));
      if (val !== null) payload[field] = val;
    }
    for (const field of [
      "drawdown_method",
      "payout_currency",
      "profit_split",
      "refund_policy",
      "additional_rules",
      "source_url",
    ]) {
      const val = str(formData.get(field), 4000);
      if (val !== null) {
        payload[field] = field === "source_url" ? (safeUrl(val) ?? val) : val;
      }
    }
    for (const field of [
      "news_trading_allowed",
      "overnight_trading_allowed",
      "weekend_trading_allowed",
      "algo_trading_allowed",
      "copy_trading_allowed",
      "ea_trading_allowed",
      "hedging_allowed",
      "stop_loss_required",
    ]) {
      const val = bool(formData.get(field));
      if (val !== null) payload[field] = val;
    }

    if (Object.keys(payload).length <= 1) {
      return {
        status: "error",
        message: "No rule changes entered.",
      };
    }

    const previous = rulesId
      ? (
          await queryDb<Record<string, unknown>>(
            `select * from public.programme_rules where id = $1 and programme_id = $2`,
            [rulesId, programmeId]
          )
        )[0] ?? null
      : null;

    if (rulesId) {
      const keys = Object.keys(payload).filter((k) => k !== "programme_id");
      if (keys.length > 0) {
        const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
        await queryDb(
          `update public.programme_rules set ${sets}, last_verified_at = now()
           where id = $${keys.length + 1} and programme_id = $${keys.length + 2}`,
          [...keys.map((k) => payload[k]), rulesId, programmeId]
        );
      }
    } else {
      await queryDb(
        `insert into public.programme_rules
           (programme_id, ${Object.keys(payload)
             .filter((k) => k !== "programme_id")
             .join(", ")})
         values ($1, ${Object.keys(payload)
           .filter((k, i) => k !== "programme_id")
           .map((_, i) => `$${i + 2}`)
           .join(", ")})`,
        [
          programmeId,
          ...Object.keys(payload)
            .filter((k) => k !== "programme_id")
            .map((k) => payload[k]),
        ]
      );
    }

    await auditLog(
      session,
      rulesId ? "rules_update" : "rules_create",
      "programme_rules",
      rulesId ?? null,
      previous,
      payload
    );
    revalidatePath("/propfirm/rules");
    return successful("Trading rules saved and published.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save rules.",
    };
  }
}

// ---------- Statistics (directly updates company_metrics with Firm-reported attribution) ----------

export async function submitMetricChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const metricName = str(formData.get("metric_name"), 60);
    const metricValue = str(formData.get("metric_value"), 100);
    if (!metricName || !metricValue) {
      throw new Error("Select a statistic and enter its value.");
    }
    const metricId = str(formData.get("metric_id"), 50);

    const previous = metricId
      ? (
          await queryDb<{ metric_value: string }>(
            `select metric_value from public.company_metrics
             where id = $1 and company_id = $2`,
            [metricId, session.companyId]
          )
        )[0]
      : null;

    await queryDb(
      `insert into public.company_metrics
         (company_id, metric_name, metric_value, metric_unit, attribution,
          source_url, last_verified_at)
       values ($1, $2, $3, $4, 'Firm-reported', $5, now())
       on conflict (company_id, metric_name, attribution) do update set
         metric_value = excluded.metric_value,
         metric_unit = excluded.metric_unit,
         source_url = excluded.source_url,
         last_verified_at = now()`,
      [
        session.companyId,
        metricName,
        metricValue,
        str(formData.get("metric_unit"), 60),
        safeUrl(str(formData.get("source_url"), 500)),
      ]
    );

    await auditLog(
      session,
      "metric_update",
      "company_metric",
      metricId ?? null,
      previous ? { previous_value: previous.metric_value } : null,
      {
        metric_name: metricName,
        metric_value: metricValue,
        metric_unit: str(formData.get("metric_unit"), 60),
        attribution: "Firm-reported",
        source_url: safeUrl(str(formData.get("source_url"), 500)),
      }
    );
    revalidatePath("/propfirm/statistics");
    revalidatePath(`/firms/${session.slug}`);
    return successful(
      "Statistic saved. It appears on your public profile as Firm-reported."
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save statistic.",
    };
  }
}

// ---------- Payout reports (directly inserts firm_payout_reports) ----------

export async function submitPayoutReportAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();

    const traderDisplayName = str(formData.get("trader_display_name"), 200);
    const accountSize = num(formData.get("account_size"));
    const programmeLabel = str(formData.get("programme_label"), 150);
    const payoutAmount = num(formData.get("payout_amount"));
    const payoutDate = str(formData.get("payout_date"), 20);
    const processingDays = int(formData.get("processing_days"));
    const paymentMethod = str(formData.get("payment_method"), 100);
    const status = str(formData.get("status"), 50) ?? "Processed";
    const referenceId = str(formData.get("reference_id"), 100);
    const notes = str(formData.get("notes"), 1000);
    const publicApproval =
      str(formData.get("public_approval"), 30) ?? "Not requested";
    const consentConfirmed = bool(formData.get("consent_confirmed")) ?? false;

    if (!traderDisplayName) {
      throw new Error("Trader display name is required.");
    }
    if (accountSize === null || accountSize <= 0) {
      throw new Error("A positive account size is required.");
    }
    if (!programmeLabel) {
      throw new Error("Programme is required.");
    }
    if (payoutAmount === null || payoutAmount < 0) {
      throw new Error("A valid payout amount is required.");
    }
    if (!payoutDate) {
      throw new Error("Payout date is required.");
    }

    const programme = await queryDb<{ id: string }>(
      `select id from public.programmes
       where company_id = $1 and programme_label = $2
       limit 1`,
      [session.companyId, programmeLabel]
    );
    if (programme.length === 0) {
      throw new Error("Programme not found for your firm.");
    }

    await queryDb(
      `insert into public.firm_payout_reports
         (company_id, submitted_by, trader_display_name, account_size,
          programme_label, payout_amount, payout_date, processing_days,
          payment_method, status, reference_id, notes, public_approval,
          consent_confirmed)
       values ($1, $2, $3, $4::numeric, $5, $6::numeric, $7::date, $8,
               $9, $10, $11, $12, $13, $14)`,
      [
        session.companyId,
        session.firmUserId,
        traderDisplayName,
        accountSize,
        programmeLabel,
        payoutAmount,
        payoutDate,
        processingDays ?? null,
        paymentMethod ?? null,
        status,
        referenceId ?? null,
        notes ?? null,
        publicApproval,
        consentConfirmed,
      ]
    );

    await auditLog(
      session,
      "payout_report_create",
      "payout_report",
      null,
      null,
      {
        trader_display_name: traderDisplayName,
        account_size: accountSize,
        programme_label: programmeLabel,
        payout_amount: payoutAmount,
        payout_date: payoutDate,
        public_approval: publicApproval,
      }
    );
    revalidatePath("/propfirm/payouts");
    revalidatePath(`/firms/${session.slug}`);
    return successful(
      "Payout report saved. It will appear on your public profile once public approval is set."
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not save payout report.",
    };
  }
}

// ---------- Direct form-action wrappers (accept FormData only) ----------

function feedbackUrl(path: string, status: "success" | "error", message: string): string {
  const params = new URLSearchParams();
  params.set("portal_status", status);
  params.set("portal_message", message);
  return `${path}?${params.toString()}`;
}

export async function profileChangesAction(formData: FormData): Promise<void> {
  try {
    await submitProfileChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/profile", "error", err instanceof Error ? err.message : "Could not update profile."));
  }
  redirect(feedbackUrl("/propfirm/profile", "success", "Profile updated and published to your public page."));
}

export async function contactChangesAction(formData: FormData): Promise<void> {
  try {
    await submitContactChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/profile", "error", err instanceof Error ? err.message : "Could not save contact."));
  }
  redirect(feedbackUrl("/propfirm/profile", "success", "Contact saved."));
}

export async function programmeChangesAction(formData: FormData): Promise<void> {
  try {
    await submitProgrammeChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/programmes", "error", err instanceof Error ? err.message : "Could not save programme."));
  }
  redirect(feedbackUrl("/propfirm/programmes", "success", "Programme saved and published."));
}

export async function offerChangesAction(formData: FormData): Promise<void> {
  try {
    await submitOfferChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/pricing", "error", err instanceof Error ? err.message : "Could not save pricing."));
  }
  redirect(feedbackUrl("/propfirm/pricing", "success", "Pricing updated and published."));
}

export async function phaseChangesAction(formData: FormData): Promise<void> {
  try {
    await submitPhaseChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/programmes", "error", err instanceof Error ? err.message : "Could not save phase."));
  }
  redirect(feedbackUrl("/propfirm/programmes", "success", "Challenge phase saved."));
}

export async function rulesChangesAction(formData: FormData): Promise<void> {
  try {
    await submitRulesChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/rules", "error", err instanceof Error ? err.message : "Could not save rules."));
  }
  redirect(feedbackUrl("/propfirm/rules", "success", "Trading rules saved and published."));
}

export async function metricChangesAction(formData: FormData): Promise<void> {
  try {
    await submitMetricChangesAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/statistics", "error", err instanceof Error ? err.message : "Could not save statistic."));
  }
  redirect(feedbackUrl("/propfirm/statistics", "success", "Statistic saved as Firm-reported."));
}

export async function payoutReportAction(formData: FormData): Promise<void> {
  try {
    await submitPayoutReportAction({ status: "idle", message: null }, formData);
  } catch (err) {
    redirect(feedbackUrl("/propfirm/payouts", "error", err instanceof Error ? err.message : "Could not save payout report."));
  }
  redirect(feedbackUrl("/propfirm/payouts", "success", "Payout report saved."));
}
