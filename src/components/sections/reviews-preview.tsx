import { ArrowRight, MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ComingSoonButton } from "@/components/coming-soon-provider";
import { SectionHeading } from "@/components/section-heading";
import { reviewPreviews } from "@/lib/content";

export function ReviewsPreview() {
  return (
    <section className="bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Community experiences"
          title="What Are Traders Saying?"
          description="Explore community feedback, reported payout experiences and complaints to better understand different trading providers."
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {reviewPreviews.map((preview) => (
            <Card
              key={preview.label}
              className="border border-border/70 bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-green/35 hover:shadow-md"
            >
              <CardContent className="flex h-full flex-col gap-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="grid size-10 place-items-center rounded-lg bg-navy text-[#34d399]">
                    <MessageSquareText className="size-5" aria-hidden="true" />
                  </span>
                  <Badge
                    variant="outline"
                    className="border-border text-[0.7rem] text-muted-foreground"
                  >
                    {preview.badge}
                  </Badge>
                </div>
                <h3 className="text-base font-semibold tracking-tight text-navy">
                  {preview.label}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {preview.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <ComingSoonButton
            feature="Reviews"
            size="lg"
            className="h-11 bg-brand-green px-5 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            Explore Reviews
            <ArrowRight className="size-4" aria-hidden="true" />
          </ComingSoonButton>
          <ComingSoonButton
            feature="Complaints"
            variant="outline"
            size="lg"
            className="h-11 px-5 text-sm font-semibold text-navy hover:bg-muted"
          >
            View Complaints
          </ComingSoonButton>
        </div>
      </div>
    </section>
  );
}
