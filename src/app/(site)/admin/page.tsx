import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Lock, ShieldAlert } from "lucide-react";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { FirmAccountsPanel } from "@/components/admin/firm-accounts-panel";
import { Card } from "@/components/ui/card";
import { getAdminSession } from "@/lib/admin-auth";
import { queryDb } from "@/lib/db";

export const metadata: Metadata = {
  title: "Admin Console | IndianProps",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-slate-50 py-16 text-center text-sm text-slate-500">
          Checking administrator session...
        </div>
      }
    >
      <AdminPageContent />
    </Suspense>
  );
}

async function AdminPageContent() {
  await connection();
  const session = await getAdminSession();

  if (!session.authorized) {
    return (
      <div className="bg-slate-50 py-16">
        <div className="mx-auto max-w-lg px-4">
          <Card className="border-slate-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-700">
              {session.reason === "forbidden" ? (
                <ShieldAlert className="size-6 text-amber-600" aria-hidden="true" />
              ) : (
                <Lock className="size-6 text-navy" aria-hidden="true" />
              )}
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              {session.reason === "forbidden"
                ? "403 — Administrator Access Required"
                : "Sign In Required"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {session.reason === "forbidden"
                ? `Signed in as ${session.user?.email ?? "unknown user"}, which is not authorized for /admin.`
                : "Use the Sign In button in the header to sign in with an authorized administrator account."}
            </p>
            <div className="mt-6">
              <Link
                href="/firms"
                className="text-sm font-semibold text-brand-green hover:underline"
              >
                Return to Trading Firms Directory
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const [companies, programmes, importLogs, history] = await Promise.all([
    queryDb<{
      id: string;
      name: string;
      slug: string;
      brand_name: string;
      legal_entity_name: string | null;
      official_website: string | null;
      business_model: string;
      trading_environment: string;
      verification_status: string;
      has_conflict: boolean;
      conflict_notes: string | null;
      cin: string | null;
      gstin: string | null;
    }>(
      `select id, name, slug, brand_name, legal_entity_name, official_website,
              business_model, trading_environment, verification_status,
              has_conflict, conflict_notes, cin, gstin
       from public.companies
       order by name asc`
    ),
    queryDb<{
      id: string;
      company_id: string;
      company_name: string;
      programme_name: string;
      programme_type: string;
    }>(
      `select p.id, p.company_id, c.name as company_name, p.programme_name, p.programme_type
       from public.programmes p
       join public.companies c on c.id = p.company_id
       order by c.name asc, p.programme_name asc`
    ),
    queryDb<{
      id: string;
      import_name: string;
      status: string;
      companies_processed: number;
      programmes_processed: number;
      offers_processed: number;
      coupons_processed: number;
      metrics_processed: number;
      started_at: string;
    }>(
      `select id, import_name, status, companies_processed, programmes_processed,
              offers_processed, coupons_processed, metrics_processed, started_at::text
       from public.data_import_logs
       order by started_at desc
       limit 10`
    ),
    queryDb<{
      id: string;
      entity_type: string;
      field_name: string;
      changed_by: string | null;
      change_reason: string | null;
      created_at: string;
    }>(
      `select id, entity_type, field_name, changed_by, change_reason, created_at::text
       from public.data_history
       order by created_at desc
       limit 15`
    ),
  ]);

  const firmAccounts = await queryDb<{
    id: string;
    company_id: string;
    company_name: string;
    slug: string;
    username: string;
    active: boolean;
    must_change_password: boolean;
    locked_until: string | null;
    last_login_at: string | null;
    created_at: string;
  }>(
    `select u.id, u.company_id, c.name as company_name, c.slug, u.username,
            u.active, u.must_change_password, u.locked_until::text,
            u.last_login_at::text, u.created_at::text
     from public.prop_firm_users u
     join public.companies c on c.id = u.company_id
     order by c.name asc`
  );

  return (
    <div className="bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <AdminDashboard
          adminEmail={session.user.email}
          companies={companies}
          programmes={programmes}
          importLogs={importLogs}
          history={history}
        />
        <div className="mt-8">
          <FirmAccountsPanel
            accounts={firmAccounts}
            companies={companies.map((c) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
            }))}
          />
        </div>
      </div>
    </div>
  );
}
