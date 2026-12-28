import { Check } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { whyPoints } from "@/lib/content";

export function WhyIndianProps() {
  return (
    <section className="relative isolate overflow-hidden bg-navy py-20 text-white sm:py-24">
      <div
        className="pointer-events-none absolute top-[-10rem] left-[-6rem] size-[26rem] rounded-full bg-brand-green/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:px-8">
        <div className="space-y-4">
          <SectionHeading
            eyebrow="Why IndianProps"
            title="More Transparency. Better-Informed Decisions."
            description="Trading evaluation businesses come in many forms. We bring their information into one clear, comparable view so you can do your own research with confidence."
            dark
          />
          <p className="max-w-lg text-sm leading-relaxed text-slate-400">
            IndianProps does not operate trading programmes, guarantee profits or
            payouts, or endorse any listed company. Our role is to make
            information easier to find and compare.
          </p>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {whyPoints.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4"
            >
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-green/20 text-[#34d399]">
                <Check className="size-3.5" aria-hidden="true" />
              </span>
              <span className="text-sm leading-relaxed text-slate-200">
                {point}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
