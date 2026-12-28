import { ArrowRight } from "lucide-react";
import { ComingSoonButton } from "@/components/coming-soon-provider";
import { cta } from "@/lib/content";

export function CallToAction() {
  return (
    <section className="relative isolate overflow-hidden bg-navy py-20 text-white sm:py-24">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(22,163,74,0.18),transparent_60%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {cta.headline}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
          {cta.description}
        </p>
        <ComingSoonButton
          feature="Explore IndianProps"
          size="lg"
          className="mt-8 h-11 bg-brand-green px-6 text-sm font-semibold text-white hover:bg-[#166534]"
        >
          {cta.button}
          <ArrowRight className="size-4" aria-hidden="true" />
        </ComingSoonButton>
      </div>
    </section>
  );
}
