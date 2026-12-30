export const PROGRAMME_TYPES = [
  "1-Step",
  "2-Step",
  "3-Step",
  "Instant",
  "Classic",
  "FastTrack",
  "ProTrack",
  "Multiplier",
  "Research Programme",
  "Other",
] as const;

export const BUSINESS_MODELS = [
  "Traditional proprietary trading",
  "Simulated trading evaluation",
  "Simulated evaluation with performance rewards",
  "Research-based evaluation lab",
  "Funded trader programme",
  "Other",
] as const;

export const TRADING_ENVIRONMENTS = [
  "Live",
  "Simulated",
  "Hybrid",
  "Unknown",
] as const;

export const CONTACT_TYPES = [
  "email",
  "phone",
  "support_url",
  "discord",
  "telegram",
  "twitter",
  "instagram",
  "linkedin",
  "youtube",
  "address",
  "other",
] as const;

export const STATISTIC_METRICS = [
  { name: "registered_users", label: "Total registered traders / users", unit: "traders" },
  { name: "active_traders", label: "Total active traders", unit: "traders" },
  { name: "challenges_purchased", label: "Total challenges purchased", unit: "challenges" },
  { name: "accounts_passed", label: "Total accounts passed", unit: "accounts" },
  { name: "funded_accounts", label: "Total funded / reward-eligible accounts", unit: "accounts" },
  { name: "total_payouts", label: "Total payouts processed", unit: "payouts" },
  { name: "total_payout_amount", label: "Total payout amount", unit: "INR" },
  { name: "highest_payout", label: "Highest individual payout", unit: "INR" },
  { name: "average_payout", label: "Average payout amount", unit: "INR" },
  { name: "latest_payout_date", label: "Latest payout date", unit: "" },
] as const;

export const ENTITY_TYPES = [
  "company",
  "programme",
  "account_offer",
  "challenge_phase",
  "programme_rules",
  "company_metric",
  "company_contact",
  "payout_report",
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export function str(value: FormDataEntryValue | null, max = 2000): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, max) : null;
}

export function num(value: FormDataEntryValue | null): number | null {
  const s = str(value, 40);
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function int(value: FormDataEntryValue | null): number | null {
  const n = num(value);
  return n === null ? null : Math.trunc(n);
}

export function bool(
  value: FormDataEntryValue | null
): boolean | null {
  const s = str(value, 10)?.toLowerCase();
  if (s === "true" || s === "on" || s === "yes") return true;
  if (s === "false" || s === "off" || s === "no") return false;
  return null;
}

export function optionalBool(
  value: FormDataEntryValue | null
): boolean | null {
  return bool(value);
}

export function safeUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? value.slice(0, 1000)
      : null;
  } catch {
    return null;
  }
}

export function isUuid(value: string | null | undefined): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${value}%`;
}
