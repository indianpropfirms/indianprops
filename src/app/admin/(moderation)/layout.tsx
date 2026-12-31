import Link from "next/link";
import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { Card } from "@/components/ui/card";
import { ReviewSignInButton } from "@/components/reviews/sign-in-button";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const session = await getAdminSession();

  if (!session.authorized) {
    return (
      <div className="bg-slate-50 py-20 min-h-screen">
        <div className="mx-auto max-w-xl px-4">
          <Card className="p-8 text-center">
            <h1 className="text-xl font-semibold text-slate-900 mb-2">
              Administrator access required
            </h1>
            <p className="text-sm text-slate-600 mb-6">
              Sign in with an authorized administrator account to continue.
            </p>
            <ReviewSignInButton callbackURL="/admin/reviews" />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center gap-4">
          <Link href="/" className="text-base font-bold text-slate-900">
            IndianProps
          </Link>
          <span className="text-sm text-slate-400">/</span>
          <span className="text-sm font-semibold text-slate-700">
            Moderation
          </span>
          <nav className="ml-auto flex items-center gap-4 text-sm">
            <Link
              href="/admin"
              className="font-medium text-slate-700 hover:text-brand-green"
            >
              Admin Console
            </Link>
            <Link
              href="/admin/reviews"
              className="font-medium text-slate-700 hover:text-brand-green"
            >
              Reviews &amp; Reports
            </Link>
            <Link
              href="/admin/payout-proofs"
              className="font-medium text-slate-700 hover:text-brand-green"
            >
              Payout Proofs
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
