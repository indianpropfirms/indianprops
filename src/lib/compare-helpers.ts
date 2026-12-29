import { formatINR } from "@/lib/format";
import type {
  CompareCompany,
  CompareDataset,
  CompareOffer,
  ComparePhase,
  CompareProgramme,
  CompareRules,
  ComparisonRow,
  ModelTab,
  ResolvedOffer,
} from "@/lib/compare-types";

export const NOT_DISCLOSED = "Not disclosed";
export const NO_OFFER = "—";
export const NONE = "None";

const CANONICAL_ORDER = ["1-Step", "2-Step", "Instant", "Other"] as const;
const CORE_MODELS = ["1-Step", "2-Step", "Instant"] as const;

/** Maps any database programme_type to one of the four comparison model tabs. */
export function classifyModel(programmeType: string): string {
  if ((CORE_MODELS as readonly string[]).includes(programmeType)) {
    return programmeType;
  }
  return "Other";
}

/** Model tabs are derived from programme types actually present in PostgreSQL. */
export function getModelTabs(dataset: CompareDataset): ModelTab[] {
  const byModel = new Map<string, Set<string>>();
  for (const p of dataset.programmes) {
    const key = classifyModel(p.programme_type);
    const set = byModel.get(key) ?? new Set<string>();
    set.add(p.programme_type);
    byModel.set(key, set);
  }
  return CANONICAL_ORDER.filter((key) => byModel.has(key)).map((key) => ({
    key,
    label: key,
    programmeTypes: Array.from(byModel.get(key) ?? []).sort(),
  }));
}

export function getModelSizes(
  dataset: CompareDataset,
  modelKey: string
): number[] {
  const programmeIds = new Set(
    dataset.programmes
      .filter((p) => classifyModel(p.programme_type) === modelKey)
      .map((p) => p.id)
  );
  const sizes = new Set(
    dataset.offers
      .filter((o) => programmeIds.has(o.programme_id))
      .map((o) => o.account_size)
  );
  return Array.from(sizes).sort((a, b) => a - b);
}

/** Default capital for a model: size offered by the most distinct firms (tie-break: smallest). */
export function getDefaultSize(
  dataset: CompareDataset,
  modelKey: string
): number | null {
  const programmeById = new Map(dataset.programmes.map((p) => [p.id, p]));
  const firmsBySize = new Map<number, Set<string>>();
  for (const offer of dataset.offers) {
    const programme = programmeById.get(offer.programme_id);
    if (!programme || classifyModel(programme.programme_type) !== modelKey) continue;
    const set = firmsBySize.get(offer.account_size) ?? new Set<string>();
    set.add(programme.company_id);
    firmsBySize.set(offer.account_size, set);
  }
  const sorted = Array.from(firmsBySize.entries()).sort(
    (a, b) => b[1].size - a[1].size || a[0] - b[0]
  );
  return sorted[0]?.[0] ?? null;
}

function formatPercent(value: number): string {
  return `${Number(value)}%`;
}

function formatTarget(
  value: number | null,
  type: string | null
): string {
  if (type === "none") return NONE;
  if (value === null) return NOT_DISCLOSED;
  if (type === "points") return `${Number(value)} pts`;
  if (type === "amount") return formatINR(value);
  return formatPercent(value);
}

function formatPhaseList(
  phases: ComparePhase[],
  extract: (phase: ComparePhase) => string,
  fallback = NOT_DISCLOSED
): string {
  if (phases.length === 0) return fallback;
  const values = phases.map(extract);
  if (values.every((v) => v === values[0])) return values[0];
  return phases
    .map((ph, index) => `P${index + 1}: ${values[index]}`)
    .join(" / ");
}

function numericValues(values: Array<number | null>): number[] {
  return values.filter((v): v is number => v !== null && Number.isFinite(v));
}

function classifyDrawdownType(raw: string | null): {
  category: string;
  detail: string | null;
} {
  if (!raw || !raw.trim()) {
    return { category: NOT_DISCLOSED, detail: null };
  }
  const text = raw.trim();
  let category = "Other";
  if (/trailing/i.test(text)) category = "Trailing";
  else if (/static/i.test(text)) category = "Static";
  return {
    category,
    detail: text.toLowerCase() === category.toLowerCase() ? null : text,
  };
}

function formatCouponValue(
  discountType: string,
  discountValue: number | null,
  description: string | null
): string {
  if (discountType === "percent" && discountValue !== null) {
    return `${Number(discountValue)}% OFF`;
  }
  if (discountType === "flat" && discountValue !== null) {
    return `${formatINR(discountValue)} OFF`;
  }
  return description?.trim() || "Offer";
}

function latestDate(values: Array<string | null | undefined>): string | null {
  const valid = values
    .filter((v): v is string => Boolean(v))
    .map((v) => new Date(v).getTime())
    .filter((t) => Number.isFinite(t));
  if (valid.length === 0) return null;
  return new Date(Math.max(...valid)).toISOString();
}

function uniqueStrings(urls: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  for (const url of urls) {
    if (url && url.trim()) seen.add(url.trim());
  }
  return Array.from(seen);
}

export function resolveOffer(
  dataset: CompareDataset,
  company: CompareCompany,
  programme: CompareProgramme,
  offer: CompareOffer,
  phases: ComparePhase[],
  rules: CompareRules | undefined
): ResolvedOffer {
  const sortedPhases = [...phases].sort((a, b) => a.phase_number - b.phase_number);

  // Profit target: phase-by-phase for multi-phase programmes, never merged into one percentage.
  let profitTarget: string;
  if (sortedPhases.length > 1) {
    const phaseTargets = sortedPhases.map((ph) =>
      formatTarget(ph.profit_target, ph.profit_target_type)
    );
    profitTarget =
      phaseTargets.every((t) => t === NOT_DISCLOSED) &&
      rules?.profit_target_percent != null
        ? formatPercent(rules.profit_target_percent)
        : formatPhaseList(sortedPhases, (ph) =>
            formatTarget(ph.profit_target, ph.profit_target_type)
          );
  } else if (sortedPhases.length === 1) {
    const ph = sortedPhases[0];
    profitTarget =
      ph.profit_target_type === "none"
        ? NONE
        : ph.profit_target !== null
          ? formatTarget(ph.profit_target, ph.profit_target_type)
          : rules?.profit_target_percent != null
            ? formatPercent(rules.profit_target_percent)
            : NOT_DISCLOSED;
  } else {
    profitTarget =
      rules?.profit_target_percent != null
        ? formatPercent(rules.profit_target_percent)
        : NOT_DISCLOSED;
  }

  // Drawdown values prefer phase-specific limits; fall back to programme rules when phases omit them.
  const dailyPhaseValues = sortedPhases.map((ph) => ph.max_daily_drawdown);
  const maxPhaseValues = sortedPhases.map((ph) => ph.max_total_drawdown);
  const hasDailyPhaseValues = numericValues(dailyPhaseValues).length > 0;
  const hasMaxPhaseValues = numericValues(maxPhaseValues).length > 0;
  const dailyDrawdown = hasDailyPhaseValues
    ? formatPhaseList(sortedPhases, (ph) =>
        ph.max_daily_drawdown !== null
          ? formatPercent(ph.max_daily_drawdown)
          : NOT_DISCLOSED
      )
    : rules?.daily_drawdown_percent != null
      ? formatPercent(rules.daily_drawdown_percent)
      : NOT_DISCLOSED;
  const maximumDrawdown = hasMaxPhaseValues
    ? formatPhaseList(sortedPhases, (ph) =>
        ph.max_total_drawdown !== null
          ? formatPercent(ph.max_total_drawdown)
          : NOT_DISCLOSED
      )
    : rules?.maximum_drawdown_percent != null
      ? formatPercent(rules.maximum_drawdown_percent)
      : NOT_DISCLOSED;

  const rawDrawdownType =
    sortedPhases.length > 0
      ? uniqueStrings(sortedPhases.map((ph) => ph.drawdown_type)).join(" / ")
      : rules?.drawdown_method ?? null;
  const { category: drawdownType, detail: drawdownTypeDetail } =
    classifyDrawdownType(rawDrawdownType || null);

  const minShare = programme.profit_share_min;
  const maxShare = programme.profit_share_max;
  let profitSplit: string;
  if (minShare !== null && maxShare !== null) {
    profitSplit =
      minShare === maxShare
        ? formatPercent(maxShare)
        : `${formatPercent(minShare)}–${formatPercent(maxShare)}`;
  } else if (maxShare !== null || minShare !== null) {
    profitSplit = formatPercent((maxShare ?? minShare) as number);
  } else {
    profitSplit = rules?.profit_split?.trim() || NOT_DISCLOSED;
  }

  const minDaysValues = sortedPhases.map((ph) => ph.min_trading_days);
  const minimumTradingDays = numericValues(minDaysValues).length
    ? formatPhaseList(sortedPhases, (ph) =>
        ph.min_trading_days !== null ? String(ph.min_trading_days) : NOT_DISCLOSED
      )
    : rules?.minimum_trading_days != null
      ? String(rules.minimum_trading_days)
      : NOT_DISCLOSED;

  const maxDaysValues = sortedPhases.map(
    (ph) => ph.max_trading_days ?? ph.time_limit_days ?? null
  );
  const maximumTradingDays = numericValues(maxDaysValues).length
    ? formatPhaseList(sortedPhases, (ph) => {
        const days = ph.max_trading_days ?? ph.time_limit_days;
        return days !== null ? `${days} days` : NOT_DISCLOSED;
      })
    : rules?.maximum_trading_days != null
      ? `${rules.maximum_trading_days} days`
      : NOT_DISCLOSED;

  const payoutFrequency =
    programme.payout_frequency?.trim() ||
    (rules?.payout_cycle_days != null
      ? `Every ${rules.payout_cycle_days} days`
      : NOT_DISCLOSED);

  const feeRefund =
    rules?.refund_policy?.trim() ||
    (programme.refundable_fee === true
      ? "Yes"
      : programme.refundable_fee === false
        ? "No"
        : NOT_DISCLOSED);

  const companyCoupons = dataset.coupons.filter(
    (c) => c.company_id === company.id
  );
  const activeCoupon =
    companyCoupons.find(
      (c) => c.programme_id === programme.id && c.is_valid_active
    ) ??
    companyCoupons.find((c) => c.programme_id === null && c.is_valid_active);
  let coupon = NO_OFFER;
  let couponNote: string | null = null;
  if (activeCoupon) {
    coupon = `${activeCoupon.coupon_code} · ${formatCouponValue(
      activeCoupon.discount_type,
      activeCoupon.discount_value,
      activeCoupon.description
    )}`;
    couponNote =
      activeCoupon.description || activeCoupon.expiry_date
        ? [
            activeCoupon.description,
            activeCoupon.expiry_date
              ? `Valid until ${activeCoupon.expiry_date}`
              : null,
          ]
            .filter(Boolean)
            .join(" — ")
        : null;
  } else if (companyCoupons.length > 0) {
    const latest = companyCoupons[0];
    coupon = latest.status;
    couponNote = "No confirmed active coupon";
  }

  const relevantSources = dataset.sources.filter(
    (s) =>
      s.company_id === company.id &&
      (s.programme_id === null || s.programme_id === programme.id)
  );
  const sourceUrls = uniqueStrings([
    ...relevantSources.map((s) => s.source_url),
    offer.source_url,
    programme.source_url,
    rules?.source_url,
    company.official_website,
  ]);

  return {
    programmeName: programme.programme_name,
    programmeType: programme.programme_type,
    feeAmount: offer.fee_amount,
    feeIncludesGst: offer.fee_includes_gst,
    offerSourceUrl: offer.source_url,
    profitTarget,
    dailyDrawdown,
    maximumDrawdown,
    drawdownType,
    drawdownTypeDetail,
    profitSplit,
    minimumTradingDays,
    maximumTradingDays,
    payoutFrequency,
    feeRefund,
    coupon,
    couponNote,
    sourceUrls,
    lastVerifiedAt: latestDate([
      offer.last_verified_at,
      programme.last_verified_at,
      rules?.last_verified_at,
      company.last_verified_at,
      ...relevantSources.map((s) => s.extracted_at),
    ]),
    sortFee: offer.fee_amount,
    sortProfitShare: maxShare ?? minShare ?? null,
    sortDailyDrawdown:
      numericValues(hasDailyPhaseValues ? dailyPhaseValues : [rules?.daily_drawdown_percent ?? null])[0] ??
      null,
    sortMaximumDrawdown:
      numericValues(hasMaxPhaseValues ? maxPhaseValues : [rules?.maximum_drawdown_percent ?? null])[0] ??
      null,
  };
}

function aggregateSort<T>(
  matches: ResolvedOffer[],
  pick: (m: ResolvedOffer) => T | null,
  mode: "min" | "max"
): T | null {
  const values = matches
    .map(pick)
    .filter((v): v is T => v !== null && Number.isFinite(Number(v)));
  if (values.length === 0) return null;
  return mode === "min"
    ? values.reduce((a, b) => (Number(a) <= Number(b) ? a : b))
    : values.reduce((a, b) => (Number(a) >= Number(b) ? a : b));
}

export function buildComparisonRows(
  dataset: CompareDataset,
  modelKey: string,
  accountSize: number | null
): ComparisonRow[] {
  const phasesByProgramme = new Map<string, ComparePhase[]>();
  for (const phase of dataset.phases) {
    const list = phasesByProgramme.get(phase.programme_id) ?? [];
    list.push(phase);
    phasesByProgramme.set(phase.programme_id, list);
  }
  const rulesByProgramme = new Map(
    dataset.rules.map((r) => [r.programme_id, r])
  );

  return dataset.companies.map((company) => {
    const programmes = dataset.programmes.filter(
      (p) => p.company_id === company.id && classifyModel(p.programme_type) === modelKey
    );
    const matches: ResolvedOffer[] = [];
    if (accountSize !== null) {
      for (const programme of programmes) {
        const offers = dataset.offers.filter(
          (o) =>
            o.programme_id === programme.id &&
            o.account_size === accountSize
        );
        for (const offer of offers) {
          matches.push(
            resolveOffer(
              dataset,
              company,
              programme,
              offer,
              phasesByProgramme.get(programme.id) ?? [],
              rulesByProgramme.get(programme.id)
            )
          );
        }
      }
    }

    const matchedProgrammeIds = new Set(
      programmes.map((p) => p.id)
    );
    const sourceRows = dataset.sources.filter(
      (s) =>
        s.company_id === company.id &&
        (s.programme_id === null || matchedProgrammeIds.has(s.programme_id))
    );

    return {
      companyId: company.id,
      slug: company.slug,
      name: company.name,
      brandName: company.brand_name,
      logoUrl: company.logo_url,
      officialWebsite: company.official_website,
      verificationStatus: company.verification_status,
      hasConflict: company.has_conflict,
      conflictNotes: company.conflict_notes,
      matches,
      sourceUrls: uniqueStrings([
        ...sourceRows.map((s) => s.source_url),
        ...matches.flatMap((m) => m.sourceUrls),
        company.official_website,
      ]),
      sourceDetails: sourceRows.map((s) => ({
        sourceType: s.source_type,
        sourceUrl: s.source_url,
        sourceTitle: s.source_title,
        verificationStatus: s.verification_status,
        extractedAt: s.extracted_at,
      })),
      verifications: dataset.verifications
        .filter((v) => v.company_id === company.id)
        .map((v) => ({
          verificationType: v.verification_type,
          status: v.status,
          summary: v.summary,
          discrepancyDetails: v.discrepancy_details,
          evidenceUrl: v.evidence_url,
          checkedAt: v.checked_at,
        })),
      lastVerifiedAt: latestDate([
        company.last_verified_at,
        ...matches.map((m) => m.lastVerifiedAt),
        ...sourceRows.map((s) => s.extracted_at),
      ]),
      sortFee: aggregateSort(matches, (m) => m.sortFee, "min"),
      sortProfitShare: aggregateSort(matches, (m) => m.sortProfitShare, "max"),
      sortDailyDrawdown: aggregateSort(matches, (m) => m.sortDailyDrawdown, "min"),
      sortMaximumDrawdown: aggregateSort(
        matches,
        (m) => m.sortMaximumDrawdown,
        "min"
      ),
    };
  });
}

/** All published offers for a firm under a model, used in the focused side-by-side view. */
export function getFirmModelOffers(
  dataset: CompareDataset,
  companyId: string,
  modelKey: string
): Array<{ accountSize: number; resolved: ResolvedOffer }> {
  const company = dataset.companies.find((c) => c.id === companyId);
  if (!company) return [];
  const programmeById = new Map(dataset.programmes.map((p) => [p.id, p]));
  const phasesByProgramme = new Map<string, ComparePhase[]>();
  for (const phase of dataset.phases) {
    const list = phasesByProgramme.get(phase.programme_id) ?? [];
    list.push(phase);
    phasesByProgramme.set(phase.programme_id, list);
  }
  const rulesByProgramme = new Map(
    dataset.rules.map((r) => [r.programme_id, r])
  );
  const result: Array<{ accountSize: number; resolved: ResolvedOffer }> = [];
  for (const offer of dataset.offers) {
    const programme = programmeById.get(offer.programme_id);
    if (
      !programme ||
      programme.company_id !== companyId ||
      classifyModel(programme.programme_type) !== modelKey
    ) {
      continue;
    }
    result.push({
      accountSize: offer.account_size,
      resolved: resolveOffer(
        dataset,
        company,
        programme,
        offer,
        phasesByProgramme.get(programme.id) ?? [],
        rulesByProgramme.get(programme.id)
      ),
    });
  }
  return result.sort(
    (a, b) =>
      a.accountSize - b.accountSize ||
      a.resolved.programmeName.localeCompare(b.resolved.programmeName)
  );
}
