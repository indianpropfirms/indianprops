"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FirmDirectoryFilters } from "@/lib/firms-queries";
import { formatAccountSize } from "@/lib/format";

type FirmsFiltersProps = {
  initialFilters: FirmDirectoryFilters;
  instruments: Array<{ code: string; name: string }>;
  accountSizes: number[];
};

const BUSINESS_MODELS = [
  "Simulated trading evaluation",
  "Research-based evaluation lab",
  "Funded trader programme",
  "Traditional proprietary trading",
  "Simulated evaluation with performance rewards",
  "Other",
];

const PROGRAMME_TYPES = [
  "Instant",
  "1-Step",
  "2-Step",
  "Classic",
  "ProTrack",
  "FastTrack",
  "3-Step",
  "Multiplier",
  "Research Programme",
];

const VERIFICATION_STATUSES = [
  "Verified",
  "Partially verified",
  "Information sourced",
  "Under review",
  "Unverified",
];

export function FirmsFilters({
  initialFilters,
  instruments,
  accountSizes,
}: FirmsFiltersProps) {
  const router = useRouter();
  const [q, setQ] = React.useState(initialFilters.q ?? "");
  const [businessModel, setBusinessModel] = React.useState(
    initialFilters.businessModel ?? ""
  );
  const [programmeType, setProgrammeType] = React.useState(
    initialFilters.programmeType ?? ""
  );
  const [instrument, setInstrument] = React.useState(
    initialFilters.instrument ?? ""
  );
  const [accountSize, setAccountSize] = React.useState(
    initialFilters.accountSize ?? ""
  );
  const [feeRange, setFeeRange] = React.useState(initialFilters.feeRange ?? "");
  const [minProfitShare, setMinProfitShare] = React.useState(
    initialFilters.minProfitShare ?? ""
  );
  const [verificationStatus, setVerificationStatus] = React.useState(
    initialFilters.verificationStatus ?? ""
  );
  const [couponOnly, setCouponOnly] = React.useState(
    Boolean(initialFilters.couponOnly)
  );

  const applyFilters = (overrides?: Partial<FirmDirectoryFilters>) => {
    const merged: FirmDirectoryFilters = {
      q,
      businessModel,
      programmeType,
      instrument,
      accountSize,
      feeRange,
      minProfitShare,
      verificationStatus,
      couponOnly,
      ...overrides,
    };
    const params = new URLSearchParams();
    if (merged.q?.trim()) params.set("q", merged.q.trim());
    if (merged.businessModel) params.set("businessModel", merged.businessModel);
    if (merged.programmeType) params.set("programmeType", merged.programmeType);
    if (merged.instrument) params.set("instrument", merged.instrument);
    if (merged.accountSize) params.set("accountSize", merged.accountSize);
    if (merged.feeRange) params.set("feeRange", merged.feeRange);
    if (merged.minProfitShare) params.set("minProfitShare", merged.minProfitShare);
    if (merged.verificationStatus)
      params.set("verificationStatus", merged.verificationStatus);
    if (merged.couponOnly) params.set("couponOnly", "true");

    const qs = params.toString();
    router.push(qs ? `/firms?${qs}` : "/firms");
  };

  const handleReset = () => {
    setQ("");
    setBusinessModel("");
    setProgrammeType("");
    setInstrument("");
    setAccountSize("");
    setFeeRange("");
    setMinProfitShare("");
    setVerificationStatus("");
    setCouponOnly(false);
    router.push("/firms");
  };

  const selectClass =
    "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-brand-green focus:outline-none";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        applyFilters();
      }}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search trading firms, brand or legal entity..."
            className="h-10 pl-9 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="submit"
            className="h-10 bg-brand-green px-5 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            <SlidersHorizontal className="mr-1.5 size-4" aria-hidden="true" />
            Apply Filters
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="h-10 px-3 text-xs text-slate-600"
          >
            <X className="mr-1 size-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Business model"
          value={businessModel}
          onChange={(e) => {
            setBusinessModel(e.target.value);
            applyFilters({ businessModel: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">All Business Models</option>
          {BUSINESS_MODELS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Programme type"
          value={programmeType}
          onChange={(e) => {
            setProgrammeType(e.target.value);
            applyFilters({ programmeType: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">All Programme Types</option>
          {PROGRAMME_TYPES.map((pt) => (
            <option key={pt} value={pt}>
              {pt}
            </option>
          ))}
        </select>

        <select
          aria-label="Trading instrument"
          value={instrument}
          onChange={(e) => {
            setInstrument(e.target.value);
            applyFilters({ instrument: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">All Instruments</option>
          {instruments.map((inst) => (
            <option key={inst.code} value={inst.code}>
              {inst.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Account size"
          value={accountSize}
          onChange={(e) => {
            setAccountSize(e.target.value);
            applyFilters({ accountSize: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">All Account Sizes</option>
          {accountSizes.map((size) => (
            <option key={size} value={String(size)}>
              {formatAccountSize(size)}
            </option>
          ))}
        </select>

        <select
          aria-label="Fee range"
          value={feeRange}
          onChange={(e) => {
            setFeeRange(e.target.value);
            applyFilters({ feeRange: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">All Fee Ranges</option>
          <option value="under-3000">Under ₹3,000</option>
          <option value="3000-10000">₹3,000 – ₹10,000</option>
          <option value="10000-25000">₹10,000 – ₹25,000</option>
          <option value="25000-plus">Above ₹25,000</option>
        </select>

        <select
          aria-label="Minimum profit share"
          value={minProfitShare}
          onChange={(e) => {
            setMinProfitShare(e.target.value);
            applyFilters({ minProfitShare: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">Any Profit / Stipend Share</option>
          <option value="70">70%+ Share</option>
          <option value="80">80%+ Share</option>
          <option value="85">85%+ Share</option>
          <option value="90">90%+ Share</option>
        </select>

        <select
          aria-label="Verification status"
          value={verificationStatus}
          onChange={(e) => {
            setVerificationStatus(e.target.value);
            applyFilters({ verificationStatus: e.target.value });
          }}
          className={selectClass}
        >
          <option value="">All Verification Statuses</option>
          {VERIFICATION_STATUSES.map((vs) => (
            <option key={vs} value={vs}>
              {vs}
            </option>
          ))}
        </select>

        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={couponOnly}
            onChange={(e) => {
              setCouponOnly(e.target.checked);
              applyFilters({ couponOnly: e.target.checked });
            }}
            className="size-4 rounded border-slate-300 text-brand-green focus:ring-brand-green"
          />
          Active Coupon Available
        </label>
      </div>
    </form>
  );
}
