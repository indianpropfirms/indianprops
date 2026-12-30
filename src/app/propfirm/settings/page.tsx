import type { Metadata } from "next";
import { connection } from "next/server";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { ChangePasswordForm } from "@/components/propfirm/change-password-form";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { queryDb } from "@/lib/db";

export const instant = false;

export const metadata: Metadata = {
  title: "Account Settings | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export default async function AccountSettingsPage() {
  await connection();
  const session = await requireFirmDashboardSession();
  const rows = await queryDb<{
    username: string;
    active: boolean;
    last_login_at: string | null;
    password_changed_at: string | null;
    created_at: string;
  }>(
    `select username, active, last_login_at::text, password_changed_at::text, created_at::text
     from public.prop_firm_users where id = $1`,
    [session.firmUserId]
  );
  const account = rows[0];

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Account details</h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Firm</dt>
              <dd className="font-medium text-slate-900">{session.firmName}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Username</dt>
              <dd className="font-medium text-slate-900">{session.username}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Account status</dt>
              <dd className="font-medium text-slate-900">
                {account?.active ? "Active" : "Disabled"}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Last sign in</dt>
              <dd className="font-medium text-slate-900">
                {account?.last_login_at
                  ? new Date(account.last_login_at).toLocaleString("en-IN")
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Password last changed</dt>
              <dd className="font-medium text-slate-900">
                {account?.password_changed_at
                  ? new Date(account.password_changed_at).toLocaleString("en-IN")
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Each listed firm has one portal account. To disable the account or
            request an administrator-assisted password reset, contact the
            IndianProps platform administrator.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Change password</h2>
          <p className="mt-1 text-xs text-slate-500">
            Changing your password signs out all other active portal sessions.
          </p>
          <div className="mt-5">
            <ChangePasswordForm />
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
