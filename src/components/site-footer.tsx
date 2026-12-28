"use client";

import Link from "next/link";
import { Globe, Mail, MessageCircle, Send } from "lucide-react";
import { Logo } from "@/components/logo";
import { ComingSoonLink } from "@/components/coming-soon-provider";
import { footerLinks, riskDisclosure, siteConfig } from "@/lib/content";

const socials = [
  { label: "X", icon: MessageCircle, feature: "IndianProps on X" },
  { label: "LinkedIn", icon: Globe, feature: "IndianProps on LinkedIn" },
  { label: "Instagram", icon: Send, feature: "IndianProps on Instagram" },
  { label: "Email", icon: Mail, feature: "Contact Us" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="max-w-sm space-y-4">
            <Logo variant="light" />
            <p className="text-sm leading-relaxed text-slate-400">
              {siteConfig.description}
            </p>
            <p className="text-xs font-medium text-[#34d399]">
              {siteConfig.tagline}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider uppercase text-white">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footerLinks.platform.map((item) => (
                <li key={item.label}>
                  {"href" in item ? (
                    <Link
                      href={item.href}
                      className="text-slate-400 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <ComingSoonLink
                      feature={item.feature}
                      className="text-slate-400"
                    >
                      {item.label}
                    </ComingSoonLink>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider uppercase text-white">
              Legal
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footerLinks.legal.map((item) => (
                <li key={item.label}>
                  {"href" in item ? (
                    <Link
                      href={item.href}
                      className="text-slate-400 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <ComingSoonLink
                      feature={item.feature}
                      className="text-slate-400"
                    >
                      {item.label}
                    </ComingSoonLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 py-6 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-400">
            © 2026 IndianProps. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            {socials.map(({ label, icon: Icon, feature }) => (
              <ComingSoonLink
                key={label}
                feature={feature}
                className="grid size-9 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 hover:border-brand-green/35 hover:text-white"
              >
                <span className="sr-only">{label} — coming soon</span>
                <Icon className="size-4" aria-hidden="true" />
              </ComingSoonLink>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/25">
        <div className="mx-auto max-w-7xl space-y-2 px-4 py-5 sm:px-6 lg:px-8">
          <p className="text-[0.7rem] leading-relaxed text-slate-400">
            {riskDisclosure}
          </p>
          <Link
            href="/risk-disclosure"
            className="inline-block text-[0.7rem] font-medium text-slate-400 underline underline-offset-4 transition-colors hover:text-[#34d399]"
          >
            Read full Risk Disclosure
          </Link>
        </div>
      </div>
    </footer>
  );
}
