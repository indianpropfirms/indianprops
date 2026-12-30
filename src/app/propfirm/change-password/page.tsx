import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { Logo } from "@/components/logo";
import { ChangePasswordForm } from "@/components/propfirm/change-password-form";
import { requireFirmSession } from "@/lib/firm-auth";

export const instant = false;

export const metadata: Metadata = {
  title: "Set Your Password | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export default async function ChangePasswordPage() {
  const session = await requireFirmSession();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Logo />
        <div className="mt-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-brand-green">
            <KeyRound className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Set your permanent password
            </h1>
            <p className="text-xs text-slate-500">Signed in as {session.username}</p>
          </div>
        </div>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          For your security, you must change the initial password before
          accessing your firm dashboard.
        </p>
        <div className="mt-6">
          <ChangePasswordForm />
        </div>
      </div>
    </main>
  );
}
