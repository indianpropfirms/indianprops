import { ArrowRight, ShieldCheck } from "lucide-react";
import { ComingSoonButton } from "@/components/coming-soon-provider";
import { SectionHeading } from "@/components/section-heading";
import { aboutParagraphs } from "@/lib/content";

export function About() {
  return (
    <section
      id="about"
      className="scroll-mt-16 border-t border-border/70 bg-muted/50 py-20 sm:py-24"
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-8">
        <div className="space-y-5">
          <SectionHeading
            eyebrow="About us"
            title="About IndianProps"
            description="Independent research, presented clearly."
          />
          <div className="inline-flex items-center gap-2 rounded-lg border border-brand-green/25 bg-brand-green-soft/60 px-3.5 py-2 text-xs font-medium text-brand-green">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Independent information platform
          </div>
          <ComingSoonButton
            feature="About IndianProps"
            variant="outline"
            size="lg"
            className="h-10 w-fit bg-white px-5 text-sm font-semibold text-navy hover:bg-muted"
          >
            Learn More
            <ArrowRight className="size-4" aria-hidden="true" />
          </ComingSoonButton>
        </div>

        <div className="space-y-4 rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-8">
          {aboutParagraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="text-[0.975rem] leading-relaxed text-slate-700"
            >
              {paragraph}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
