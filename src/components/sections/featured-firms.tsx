import Link from "next/link";
import { ArrowRight, BadgeIndianRupee } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { formatINR } from "@/lib/format";
import type { LandingFirm } from "@/lib/landing-queries";

const MODEL_LABELS: Record<string, string> = {
  "1-Step": "1-Step",
  "2-Step": "2-Step",
  Instant: "Instant",
  Classic: "Classic",
  FastTrack: "FastTrack",
  ProTrack: "ProTrack",
  Other: "Special",
};

function modelLabel(type: string): string {
  return MODEL_LABELS[type] ?? type;
}

/**
 * Compact firm strip for the landing page: logo, name, starting fee and top
 * profit split for each listed firm, linking into the directory and compare.
 */
export function FeaturedFirms({ firms }: { firms: LandingFirm[] }) {
  return (
    <section id="firms" className="bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Live directory"
            title="Trading Firms Listed on IndianProps"
            description="Fees, rules and profit splits shown here come straight from each firm's official disclosures, updated as providers publish changes."
          />
          <Link
            href="/firms"
            className="inline-flex h-10 w-fit shrink-0 items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
          >
            Explore All Firms
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {firms.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
            No firms are listed yet. Check back soon.
          </p>
        ) : (
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {firms.map((firm) => (
              <li key={firm.id}>
                <Link
                  href={`/firms/${firm.slug}`}
                  className="group flex h-full flex-col gap-3 rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-green/35 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                >
                  <div className="flex items-center gap-3">
                    {firm.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={firm.logo_url}
                        alt={`${firm.name} logo`}
                        width={40}
                        height={40}
                        loading="lazy"
                        className="size-10 shrink-0 rounded-lg border border-border bg-white object-contain"
                      />
                    ) : (
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-navy text-xs font-bold text-white">
                        {firm.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy group-hover:text-brand-green">
                        {firm.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {firm.business_model}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-muted/60 px-2.5 py-2">
                      <p className="text-[10px] text-muted-foreground">
                        From
                      </p>
                      <p className="font-semibold text-navy">
                        {firm.min_fee !== null ? formatINR(firm.min_fee) : "—"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/60 px-2.5 py-2">
                      <p className="text-[10px] text-muted-foreground">
                        Up to
                      </p>
                      <p className="font-semibold text-navy">
                        {firm.max_profit_share !== null
                          ? `${firm.max_profit_share}% split`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {firm.programme_types.slice(0, 3).map((type) => (
                      <span
                        key={type}
                        className="rounded-full border border-brand-green/25 bg-brand-green-soft/60 px-2 py-0.5 text-[10px] font-medium text-brand-green"
                      >
                        {modelLabel(type)}
                      </span>
                    ))}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 flex items-center gap-1.5 text-xs text-muted-foreground">
          <BadgeIndianRupee className="size-3.5 shrink-0" aria-hidden="true" />
          Figures are company-reported from official pages; undisclosed values
          are never invented. Listing does not imply SEBI registration or
          endorsement.
        </p>
      </div>
    </section>
  );
}
