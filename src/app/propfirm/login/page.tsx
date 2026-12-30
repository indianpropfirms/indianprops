import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { LoginForm } from "@/components/propfirm/login-form";
import { getFirmSession } from "@/lib/firm-auth";

export const instant = false;

export const metadata: Metadata = {
  title: "Prop Firm Sign In | IndianProps",
  description: "Private sign-in for registered IndianProps prop firm partners.",
  robots: { index: false, follow: false },
};

export default async function PropFirmLoginPage() {
  const session = await getFirmSession();
  if (session) {
    redirect(
      session.mustChangePassword
        ? "/propfirm/change-password"
        : "/propfirm/dashboard"
    );
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative">
          <Logo variant="light" />
        </div>
        <div className="relative max-w-md space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-200">
            <ShieldCheck className="size-3.5 text-[#34d399]" aria-hidden="true" />
            Partner Access
          </span>
          <h1 className="text-3xl font-bold leading-tight">
            Manage your firm&apos;s presence on IndianProps.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Update your profile, programmes, pricing, trading rules and
            firm-reported statistics. All public changes are reviewed before
            publishing.
          </p>
        </div>
        <p className="relative text-xs text-slate-400">
          Authorised personnel only. Activity is logged and monitored.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center bg-slate-50 px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Prop Firm Portal
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Sign in with the credentials issued to your firm.
          </p>
          <div className="mt-7">
            <LoginForm />
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          Need access or a password reset? Contact the IndianProps platform
          administrator.
        </p>
      </div>
    </main>
  );
}
