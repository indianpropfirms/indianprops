import { ArrowRight, TicketPercent } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ComingSoonButton } from "@/components/coming-soon-provider";
import { SectionHeading } from "@/components/section-heading";
import { formatDateValue } from "@/lib/format";
import type { LandingCoupon } from "@/lib/landing-queries";

/**
 * Real active coupons from the database. Only coupons with Active status and
 * unexpired dates are ever listed here, per platform policy.
 */
export function CouponsPreview({ coupons }: { coupons: LandingCoupon[] }) {
  return (
    <section className="border-y border-border/70 bg-muted/50 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Coupons & deals"
            title="Active Codes from Listed Firms"
            description="Only discount codes confirmed on official firm pages are shown. Expired or unverified codes are never listed as active."
          />
          <ComingSoonButton
            feature="Coupons & Deals"
            size="lg"
            className="h-10 w-fit shrink-0 bg-navy px-5 text-sm font-semibold text-white hover:bg-navy-soft"
          >
            Explore All Deals
            <ArrowRight className="size-4" aria-hidden="true" />
          </ComingSoonButton>
        </div>

        {coupons.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
            No confirmed active coupons right now. Check back after firms
            publish new offers.
          </p>
        ) : (
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {coupons.map((coupon) => (
              <Card
                key={`${coupon.firm_slug}-${coupon.coupon_code}`}
                className="border border-border/70 bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-green/35 hover:shadow-md"
              >
                <CardContent className="flex h-full flex-col gap-4 p-6">
                  <div className="flex items-center justify-between gap-2">
                    {coupon.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coupon.logo_url}
                        alt={`${coupon.firm_name} logo`}
                        width={40}
                        height={40}
                        loading="lazy"
                        className="size-10 rounded-lg border border-border bg-white object-contain"
                      />
                    ) : (
                      <span className="grid size-10 place-items-center rounded-lg bg-brand-green-soft text-brand-green">
                        <TicketPercent className="size-5" aria-hidden="true" />
                      </span>
                    )}
                    <Badge
                      variant="outline"
                      className="border-brand-green/30 bg-brand-green-soft text-[0.7rem] text-brand-green"
                    >
                      {coupon.discount_label ?? "Offer"}
                    </Badge>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                      {coupon.firm_name}
                    </p>
                    <h3 className="text-lg font-semibold tracking-tight text-navy">
                      <code className="rounded-lg border border-dashed border-brand-green/40 bg-brand-green-soft/50 px-2.5 py-1 font-mono text-base">
                        {coupon.coupon_code}
                      </code>
                    </h3>
                  </div>
                  {coupon.description && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {coupon.description}
                    </p>
                  )}
                  <div className="mt-auto space-y-2 rounded-lg border border-dashed border-border bg-muted/60 px-3.5 py-2.5">
                    {coupon.terms && (
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {coupon.terms}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {coupon.expiry_date
                        ? `Valid until ${formatDateValue(coupon.expiry_date)}`
                        : "No expiry disclosed — confirm on the firm's official page before checkout."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
