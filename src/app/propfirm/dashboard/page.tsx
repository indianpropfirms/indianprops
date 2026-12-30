import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeIndianRupee,
  CalendarClock,
  ClipboardList,
  Gauge,
  Layers,
  PieChart,
  Ruler,
  Users,
} from "lucide-react";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { getFirmDashboardStats } from "@/lib/propfirm-queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export default async function FirmDashboardPage() {
  await connection();
  const session = await requireFirmDashboardSession();
  const stats = await getFirmDashboardStats(session.companyId);

  const cards = [
    {
      label: "Total trading programmes",
      value: stats.programmeCount,
      icon: Layers,
      href: "/propfirm/programmes",
    },
    {
      label: "Account sizes offered",
      value: stats.accountSizeCount,
      icon: Ruler,
      href: "/propfirm/pricing",
    },
    {
      label: "Registered users (firm-reported)",
      value: stats.registeredUsers ?? "Not reported",
      icon: Users,
      href: "/propfirm/statistics",
    },
    {
      label: "Total payouts processed (firm-reported)",
      value: stats.totalPayouts ?? "Not reported",
      icon: ClipboardList,
      href: "/propfirm/statistics",
    },
    {
      label: "Total payout amount (firm-reported)",
      value: stats.totalPayoutAmount ?? "Not reported",
      icon: BadgeIndianRupee,
      href: "/propfirm/statistics",
    },
    {
      label: "Latest payout date",
      value: stats.latestPayoutDate ?? "Not reported",
      icon: CalendarClock,
      href: "/propfirm/payouts",
    },
    {
      label: "Profile completion",
      value: `${stats.profileCompletion}%`,
      icon: Gauge,
      href: "/propfirm/profile",
    },
    {
      label: "Pending changes awaiting approval",
      value: stats.pendingChanges,
      icon: PieChart,
      href: "/propfirm/settings",
    },
  ];

  return (
    <PortalShell session={session}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-brand-green uppercase">
                Firm Portal
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                Welcome, {session.firmName}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Review your live presence, submit updates, and track approvals.
                All public changes are reviewed by IndianProps before publishing.
              </p>
            </div>
            <Link
              href={`/firms/${session.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              View public profile
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, href }) => (
            <Link
              key={label}
              href={href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-green/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{label}</span>
                <Icon className="size-4 text-brand-green" aria-hidden="true" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-brand-green opacity-0 transition group-hover:opacity-100">
                Open <ArrowUpRight className="size-3" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              Manage your listing
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Updates are saved as submissions and reviewed before appearing on
              your public profile.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[
                { label: "Edit firm profile", href: "/propfirm/profile" },
                { label: "Manage programmes", href: "/propfirm/programmes" },
                { label: "Pricing & challenges", href: "/propfirm/pricing" },
                { label: "Trading rules", href: "/propfirm/rules" },
                { label: "Business statistics", href: "/propfirm/statistics" },
                { label: "Payout reports", href: "/propfirm/payouts" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-800 hover:border-brand-green/40 hover:bg-slate-50"
                >
                  {link.label}
                  <ArrowUpRight className="size-3.5 text-slate-400" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              Submission status
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Live overview of what is awaiting IndianProps review.
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-3">
                <dt className="text-slate-600">Profile / programme changes pending</dt>
                <dd className="font-semibold text-slate-900">{stats.pendingChanges}</dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-3">
                <dt className="text-slate-600">Payout reports awaiting public approval</dt>
                <dd className="font-semibold text-slate-900">
                  {stats.pendingPayoutApprovals}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-3">
                <dt className="text-slate-600">Active offers listed</dt>
                <dd className="font-semibold text-slate-900">{stats.activeCoupons}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-slate-500">
              Your existing published information remains visible while new
              submissions are reviewed.
            </p>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
