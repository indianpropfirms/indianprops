"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireFirmDashboardSession, type FirmSession } from "@/lib/firm-auth";
import { queryDb } from "@/lib/db";
import {
  bool,
  int,
  isUuid,
  num,
  safeUrl,
  str,
  type EntityType,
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

async function createChangeRequest(input: {
  session: FirmSession;
  entityType: EntityType;
  entityId: string | null;
  action: "create" | "update" | "delete";
  payload: Record<string, unknown>;
  previousValue?: Record<string, unknown> | null;
  note?: string | null;
}): Promise<void> {
  await queryDb(
    `insert into public.firm_change_requests
       (company_id, submitted_by, entity_type, entity_id, action, payload,
        previous_value, submitted_note)
     values ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8)`,
    [
      input.session.companyId,
      input.session.firmUserId,
      input.entityType,
      input.entityId,
      input.action,
      JSON.stringify(input.payload),
      input.previousValue ? JSON.stringify(input.previousValue) : null,
      input.note ?? null,
    ]
  );
  await queryDb(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id,
        previous_value, new_value, status)
     values ($1, 'firm_admin', $2, $3, $4, $5, $6::jsonb, $7::jsonb, 'Pending')`,
    [
      input.session.companyId,
      input.session.username,
      `${input.action}_submitted`,
      input.entityType,
      input.entityId,
      input.previousValue ? JSON.stringify(input.previousValue) : null,
      JSON.stringify(input.payload),
    ]
  );
  revalidatePath("/propfirm/dashboard");
  revalidatePath("/admin");
}

/**
 * Verifies that a referenced entity ID belongs to the authenticated firm.
 * Never trusts a company_id from form input.
 */
async function assertOwnedEntity(
  entityType: EntityType,
  entityId: string | null | undefined,
  companyId: string
): Promise<void> {
  if (!entityId) return;
  if (!isUuid(entityId)) throw new Error("Invalid record reference.");

  const ownershipQueries: Record<
    EntityType,
    { sql: string; table: string }
  > = {
    company: {
      sql: `select 1 from public.companies where id = $1 and id = $2`,
      table: "companies",
    },
    programme: {
      sql: `select 1 from public.programmes where id = $1 and company_id = $2`,
      table: "programmes",
    },
    account_offer: {
      sql: `select 1 from public.account_offers o
            join public.programmes p on p.id = o.programme_id
            where o.id = $1 and p.company_id = $2`,
      table: "account_offers",
    },
    challenge_phase: {
      sql: `select 1 from public.challenge_phases ph
            join public.programmes p on p.id = ph.programme_id
            where ph.id = $1 and p.company_id = $2`,
      table: "challenge_phases",
    },
    programme_rules: {
      sql: `select 1 from public.programme_rules r
            join public.programmes p on p.id = r.programme_id
            where r.id = $1 and p.company_id = $2`,
      table: "programme_rules",
    },
    company_metric: {
      sql: `select 1 from public.company_metrics where id = $1 and company_id = $2`,
      table: "company_metrics",
    },
    company_contact: {
      sql: `select 1 from public.company_contacts where id = $1 and company_id = $2`,
      table: "company_contacts",
    },
    payout_report: {
      sql: `select 1 from public.firm_payout_reports where id = $1 and company_id = $2`,
      table: "firm_payout_reports",
    },
  };

  const rows = await queryDb(ownershipQueries[entityType].sql, [
    entityId,
    companyId,
  ]);
  if (rows.length === 0) {
    throw new Error("This record does not belong to your firm.");
  }
}

function successful(message: string): ManagementActionState {
  return { status: "success", message };
}

// ---------- Firm profile ----------

const COMPANY_TEXT_FIELDS = [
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
] as const;

const DETAILS_TEXT_FIELDS = [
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
] as const;

export async function submitProfileChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const companyPayload: Record<string, unknown> = {};
    const detailsPayload: Record<string, unknown> = {};

    for (const field of COMPANY_TEXT_FIELDS) {
      const val = str(formData.get(field), field === "company_description" ? 10000 : 500);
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

    for (const field of DETAILS_TEXT_FIELDS) {
      const val = str(
        formData.get(field),
        field === "general_faq" || field === "refund_policy" ? 10000 : 2000
      );
      if (val !== null) {
        detailsPayload[field] =
          field === "terms_url" ? (safeUrl(val) ?? val) : val;
      }
    }
    const minimumAge = int(formData.get("minimum_age"));
    if (minimumAge !== null && minimumAge >= 12 && minimumAge <= 100) {
      detailsPayload.minimum_age = minimumAge;
    }

    // Only include uploaded social links if provided (never clear existing values with empty input)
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

    if (Object.keys(companyPayload).length === 0 && Object.keys(detailsPayload).length === 0) {
      return {
        status: "error",
        message: "No changes entered. Leave a field blank to keep its current value.",
      };
    }

    await createChangeRequest({
      session,
      entityType: "company",
      entityId: session.companyId,
      action: "update",
      payload: { company: companyPayload, details: detailsPayload },
      note: str(formData.get("submitted_note"), 500),
    });
    return successful(
      "Profile changes submitted for IndianProps review. Your current published information remains visible."
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit changes.",
    };
  }
}

export async function submitContactChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const contactId = str(formData.get("contact_id"), 50);
    await assertOwnedEntity("company_contact", contactId, session.companyId);
    const action = formData.get("delete") === "true" ? "delete" : "upsert";

    if (action === "delete") {
      if (!contactId) throw new Error("Select a contact to remove.");
      const existing = await queryDb<Record<string, unknown>>(
        `select contact_type, contact_value, label from public.company_contacts
         where id = $1 and company_id = $2`,
        [contactId, session.companyId]
      );
      await createChangeRequest({
        session,
        entityType: "company_contact",
        entityId: contactId,
        action: "delete",
        payload: {},
        previousValue: existing[0] ?? null,
      });
      return successful("Contact removal submitted for review.");
    }

    const contactType = str(formData.get("contact_type"), 40);
    const contactValue = str(formData.get("contact_value"), 500);
    if (!contactType || !contactValue) {
      throw new Error("Contact type and value are required.");
    }
    const payload = {
      contact_type: contactType,
      contact_value: contactValue,
      label: str(formData.get("label"), 120),
      source_url: safeUrl(str(formData.get("source_url"), 500)),
    };
    await createChangeRequest({
      session,
      entityType: "company_contact",
      entityId: contactId || null,
      action: contactId ? "update" : "create",
      payload,
    });
    return successful("Contact submitted for review.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit contact.",
    };
  }
}

// ---------- Programmes, pricing/challenges, phases and rules ----------

export async function submitProgrammeChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const programmeId = str(formData.get("programme_id"), 50);
    await assertOwnedEntity("programme", programmeId, session.companyId);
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
      await createChangeRequest({
        session,
        entityType: "programme",
        entityId: programmeId,
        action: "delete",
        payload: {},
        previousValue: previous[0] ?? null,
      });
      return successful("Programme removal submitted for review.");
    }

    const payload: Record<string, unknown> = {};
    const name = str(formData.get("programme_name"), 150);
    const ptype = str(formData.get("programme_type"), 60);
    const slug = str(formData.get("programme_slug"), 120);
    if (action === "create") {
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
    }

    await createChangeRequest({
      session,
      entityType: "programme",
      entityId: programmeId || null,
      action,
      payload,
      note: str(formData.get("submitted_note"), 500),
    });
    return successful(
      `Programme ${action === "create" ? "creation" : "update"} submitted for review.`
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit programme.",
    };
  }
}

export async function submitOfferChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const offerId = str(formData.get("offer_id"), 50);
    const programmeId = str(formData.get("programme_id"), 50);
    if (!programmeId) throw new Error("Select a programme.");
    await assertOwnedEntity("programme", programmeId, session.companyId);
    await assertOwnedEntity("account_offer", offerId, session.companyId);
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
      await createChangeRequest({
        session,
        entityType: "account_offer",
        entityId: offerId,
        action: "delete",
        payload: {},
        previousValue: previous[0] ?? null,
      });
      return successful("Account size removal submitted for review.");
    }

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

    await createChangeRequest({
      session,
      entityType: "account_offer",
      entityId: offerId || null,
      action,
      payload,
    });
    return successful("Pricing change submitted for review.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit pricing.",
    };
  }
}

export async function submitPhaseChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const phaseId = str(formData.get("phase_id"), 50);
    const programmeId = str(formData.get("programme_id"), 50);
    if (!programmeId) throw new Error("Select a programme.");
    await assertOwnedEntity("programme", programmeId, session.companyId);
    await assertOwnedEntity("challenge_phase", phaseId, session.companyId);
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
      await createChangeRequest({
        session,
        entityType: "challenge_phase",
        entityId: phaseId,
        action: "delete",
        payload: {},
        previousValue: previous[0] ?? null,
      });
      return successful("Phase removal submitted for review.");
    }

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

    await createChangeRequest({
      session,
      entityType: "challenge_phase",
      entityId: phaseId || null,
      action,
      payload,
    });
    return successful("Challenge phase submitted for review.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit phase.",
    };
  }
}

export async function submitRulesChangesAction(
  _prev: ManagementActionState,
  formData: FormData
): Promise<ManagementActionState> {
  try {
    const session = await requireFirmActionSession();
    const rulesId = str(formData.get("rules_id"), 50);
    const programmeId = str(formData.get("programme_id"), 50);
    if (!programmeId) throw new Error("Select a programme.");
    await assertOwnedEntity("programme", programmeId, session.companyId);
    await assertOwnedEntity("programme_rules", rulesId, session.companyId);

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

    await createChangeRequest({
      session,
      entityType: "programme_rules",
      entityId: rulesId || null,
      action: rulesId ? "update" : "create",
      payload,
    });
    return successful("Trading rules submitted for review.");
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit rules.",
    };
  }
}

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
    await assertOwnedEntity("company_metric", metricId, session.companyId);

    const previous = metricId
      ? await queryDb<{ metric_value: string }>(
          `select metric_value from public.company_metrics
           where id = $1 and company_id = $2`,
          [metricId, session.companyId]
        )
      : [];

    const payload = {
      metric_name: metricName,
      metric_value: metricValue,
      metric_unit: str(formData.get("metric_unit"), 60),
      attribution: "Firm-reported",
      source_url: safeUrl(str(formData.get("source_url"), 500)),
    };

    await createChangeRequest({
      session,
      entityType: "company_metric",
      entityId: metricId || null,
      action: metricId ? "update" : "create",
      payload,
      previousValue: previous[0]
        ? { previous_value: previous[0].metric_value }
        : null,
      note: str(formData.get("submitted_note"), 500),
    });
    return successful(
      "Statistic submitted as Firm-reported, awaiting IndianProps review."
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit statistic.",
    };
  }
}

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
    const publicApproval = str(formData.get("public_approval"), 30) ?? "Not requested";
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

    await queryDb(
      `insert into public.firm_audit_logs
         (company_id, actor_type, actor_label, action, entity_type, entity_id,
          status)
       values ($1, 'firm_admin', $2, 'payout_report_submitted', 'payout_report',
               null, 'Recorded')`,
      [session.companyId, session.username]
    );

    revalidatePath("/propfirm/payouts");
    revalidatePath("/admin");

    return successful(
      "Payout report submitted. It will be reviewed before any public display."
    );
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not submit payout report.",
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
    redirect(feedbackUrl("/propfirm/profile", "success", "Profile changes submitted for IndianProps review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/profile", "error", err instanceof Error ? err.message : "Could not submit profile changes."));
  }
}

export async function contactChangesAction(formData: FormData): Promise<void> {
  try {
    await submitContactChangesAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/profile", "success", "Contact changes submitted for review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/profile", "error", err instanceof Error ? err.message : "Could not submit contact changes."));
  }
}

export async function programmeChangesAction(formData: FormData): Promise<void> {
  try {
    await submitProgrammeChangesAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/programmes", "success", "Programme change submitted for review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/programmes", "error", err instanceof Error ? err.message : "Could not submit programme changes."));
  }
}

export async function offerChangesAction(formData: FormData): Promise<void> {
  try {
    await submitOfferChangesAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/pricing", "success", "Pricing change submitted for IndianProps review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/pricing", "error", err instanceof Error ? err.message : "Could not submit pricing changes."));
  }
}

export async function phaseChangesAction(formData: FormData): Promise<void> {
  try {
    await submitPhaseChangesAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/programmes", "success", "Challenge phase submitted for review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/programmes", "error", err instanceof Error ? err.message : "Could not submit phase changes."));
  }
}

export async function rulesChangesAction(formData: FormData): Promise<void> {
  try {
    await submitRulesChangesAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/rules", "success", "Trading rules submitted for review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/rules", "error", err instanceof Error ? err.message : "Could not submit trading rules."));
  }
}

export async function metricChangesAction(formData: FormData): Promise<void> {
  try {
    await submitMetricChangesAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/statistics", "success", "Statistic submitted as Firm-reported, awaiting review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/statistics", "error", err instanceof Error ? err.message : "Could not submit statistic."));
  }
}

export async function payoutReportAction(formData: FormData): Promise<void> {
  try {
    await submitPayoutReportAction({ status: "idle", message: null }, formData);
    redirect(feedbackUrl("/propfirm/payouts", "success", "Payout report submitted for review."));
  } catch (err) {
    redirect(feedbackUrl("/propfirm/payouts", "error", err instanceof Error ? err.message : "Could not submit payout report."));
  }
}
