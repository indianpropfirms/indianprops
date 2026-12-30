import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { riskDisclosure } from "@/lib/content";

export const metadata: Metadata = {
  title: "Risk Disclosure | IndianProps",
  description:
    "Read the IndianProps trading risk disclosure and understand the independent nature of the platform.",
  alternates: { canonical: "/risk-disclosure" },
  openGraph: {
    title: "Risk Disclosure | IndianProps",
    description:
      "IndianProps is an independent information, comparison and review platform. Read the full risk disclosure.",
    url: "/risk-disclosure",
  },
};

export default function RiskDisclosurePage() {
  return (
    <div className="bg-background py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-brand-green focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </Link>

        <div className="mt-8 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-green/25 bg-brand-green-soft/60 px-3 py-1 text-xs font-semibold text-brand-green">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Legal information
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Risk Disclosure
          </h1>
        </div>

        <div className="mt-8 rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-8">
          <p className="text-[0.975rem] leading-8 text-slate-700">
            {riskDisclosure}
          </p>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          For questions about this disclosure, reach out through the Contact Us
          link in the footer once that feature is available.
        </p>
      </div>
    </div>
  );
}
