import { ArrowRight, TicketPercent } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ComingSoonButton } from "@/components/coming-soon-provider";
import { SectionHeading } from "@/components/section-heading";
import { couponPreviews } from "@/lib/content";

export function CouponsPreview() {
  return (
    <section className="border-y border-border/70 bg-muted/50 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Coupons & deals"
            title="Find the Latest Trading Firm Deals"
            description="Discover available discounts and promotional offers to help you explore trading programmes at better prices."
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

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {couponPreviews.map((coupon) => (
            <Card
              key={coupon.title}
              className="border border-border/70 bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-green/35 hover:shadow-md"
            >
              <CardContent className="flex h-full flex-col gap-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-green-soft text-brand-green">
                    <TicketPercent className="size-5" aria-hidden="true" />
                  </span>
                  <Badge
                    variant="outline"
                    className="border-brand-green/30 bg-brand-green-soft text-[0.7rem] text-brand-green"
                  >
                    {coupon.badge}
                  </Badge>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                    {coupon.category}
                  </p>
                  <h3 className="text-lg font-semibold tracking-tight text-navy">
                    {coupon.title}
                  </h3>
                </div>
                <div className="mt-auto rounded-lg border border-dashed border-border bg-muted/60 px-3.5 py-2.5 text-center text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  No active code shown
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {coupon.note}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
