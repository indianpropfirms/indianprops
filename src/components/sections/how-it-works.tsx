import { SectionHeading } from "@/components/section-heading";
import { steps } from "@/lib/content";

export function HowItWorks() {
  return (
    <section className="bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="A Clear Path from Discovery to Decision"
          description="Four simple steps to organise your research before you engage with any third-party provider."
          align="center"
        />

        <ol className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div
            className="pointer-events-none absolute top-10 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-transparent via-brand-green/30 to-transparent lg:block"
            aria-hidden="true"
          />
          {steps.map((step) => (
            <li
              key={step.number}
              className="relative rounded-xl border border-border/70 bg-card p-6 shadow-xs"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-navy text-sm font-semibold text-[#34d399] ring-1 ring-brand-green/25">
                {step.number}
              </span>
              <h3 className="mt-5 text-lg font-semibold tracking-tight text-navy">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
