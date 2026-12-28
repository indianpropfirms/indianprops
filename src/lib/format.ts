export function formatINR(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === "") {
    return "Not disclosed";
  }
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return "Not disclosed";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatAccountSize(
  size: number | string | null | undefined
): string {
  if (size === null || size === undefined || size === "") {
    return "Not disclosed";
  }
  const num = typeof size === "string" ? Number(size) : size;
  if (!Number.isFinite(num)) return "Not disclosed";
  if (num >= 10_000_000) {
    const cr = num / 10_000_000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(1)} Cr`;
  }
  if (num >= 100_000) {
    const l = num / 100_000;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
  }
  if (num >= 1_000) {
    const k = num / 1_000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(0)}K`;
  }
  return formatINR(num);
}

export function formatDateValue(
  value: string | Date | null | undefined
): string {
  if (!value) return "Not disclosed";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Not disclosed";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatBoolRule(value: boolean | null | undefined): string {
  if (value === true) return "Allowed";
  if (value === false) return "Not allowed";
  return "Not disclosed";
}

export function formatPercent(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "Not disclosed";
  }
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return "Not disclosed";
  return `${num}%`;
}

export function displayOrNotDisclosed(
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined || String(value).trim() === "") {
    return "Not disclosed";
  }
  return String(value);
}
