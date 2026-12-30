"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  FileCheck2,
  Gauge,
  KeyRound,
  Layers,
  LogOut,
  Menu,
  ReceiptText,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { firmLogoutAction } from "@/app/propfirm/actions";
import { Logo } from "@/components/logo";
import type { FirmSession } from "@/lib/firm-auth";
import { cn } from "cn";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/propfirm/dashboard", icon: Gauge },
  { label: "Firm Profile", href: "/propfirm/profile", icon: Building2 },
  { label: "Trading Programmes", href: "/propfirm/programmes", icon: Layers },
  { label: "Pricing & Challenges", href: "/propfirm/pricing", icon: ReceiptText },
  { label: "Trading Rules", href: "/propfirm/rules", icon: SlidersHorizontal },
  { label: "Statistics", href: "/propfirm/statistics", icon: BarChart3 },
  { label: "Payout Reports", href: "/propfirm/payouts", icon: FileCheck2 },
  { label: "Account Settings", href: "/propfirm/settings", icon: KeyRound },
] as const;

export function PortalShell({
  session,
  children,
}: {
  session: FirmSession;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const activeItem =
    NAV_ITEMS.find((item) => pathname === item.href) ?? NAV_ITEMS[0];

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-slate-200">
      <div className="border-b border-white/10 px-5 py-5">
        <Logo variant="light" />
        <div className="mt-4 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
          <p className="truncate text-sm font-semibold text-white">
            {session.firmName}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            Signed in as {session.username}
          </p>
        </div>
      </div>

      <nav aria-label="Firm portal" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-green text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <form action={firmLogoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Logout
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebar}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative h-full w-72 max-w-[85vw]">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 z-10 rounded-lg bg-white/10 p-1.5 text-white"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <h1 className="text-base font-semibold text-slate-900">
              {activeItem.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 sm:inline-flex">
              {session.firmName}
            </span>
            <Link
              href={`/firms/${session.slug}`}
              target="_blank"
              className="text-xs font-medium text-brand-green hover:underline"
            >
              View public profile
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
