import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Building2, Info } from "lucide-react";
import { FirmCard } from "@/components/firms/firm-card";
import { FirmsFilters } from "@/components/firms/firms-filters";
import {
  getAvailableFilterOptions,
  getFirmsDirectory,
  type FirmDirectoryFilters,
} from "@/lib/firms-queries";

export const metadata: Metadata = {
  title: "Explore Trading Firms | IndianProps",
  description:
    "Compare Indian proprietary trading firms, funded trader programmes, and research-based evaluation labs with transparent rules, fees, and sourced data.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pickString(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

export default function FirmsDirectoryPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-slate-50 py-14 text-center text-sm text-slate-500">
          Loading trading firms directory...
        </div>
      }
    >
      <FirmsDirectoryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FirmsDirectoryContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const filters: FirmDirectoryFilters = {
    q: pickString(sp.q),
    businessModel: pickString(sp.businessModel),
    programmeType: pickString(sp.programmeType),
    instrument: pickString(sp.instrument),
    accountSize: pickString(sp.accountSize),
    feeRange: pickString(sp.feeRange),
    minProfitShare: pickString(sp.minProfitShare),
    verificationStatus: pickString(sp.verificationStatus),
    couponOnly: pickString(sp.couponOnly) === "true",
  };

  const [firms, filterOptions] = await Promise.all([
    getFirmsDirectory(filters),
    getAvailableFilterOptions(),
  ]);

  return (
    <div className="bg-slate-50 py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <Building2 className="size-3.5" aria-hidden="true" />
            Updated from Official Sources
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Explore Indian Trading Firms
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Compare proprietary trading firms, simulated evaluation platforms, and
            research-based stipend labs. All figures are sourced from official
            company disclosures; undisclosed fields are marked{" "}
            <span className="font-medium text-slate-800">Not disclosed</span>.
          </p>
        </div>

        <div className="mt-6">
          <FirmsFilters
            initialFilters={filters}
            instruments={filterOptions.instruments}
            accountSizes={filterOptions.accountSizes}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{firms.length}</strong>{" "}
            {firms.length === 1 ? "firm" : "firms"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Info className="size-3.5 text-slate-400" aria-hidden="true" />
            Listing does not imply SEBI registration or endorsement.
          </span>
        </div>

        {firms.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-medium text-slate-800">
              No trading firms match your current filters.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing one or more filters to view all listed providers.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {firms.map((firm) => (
              <FirmCard key={firm.id} firm={firm} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
