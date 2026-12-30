"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import {
  adminCreateFirmAccountAction,
  adminResetFirmPasswordAction,
  adminSetFirmAccountActiveAction,
  adminUnlockFirmAccountAction,
} from "@/app/(site)/admin/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export type FirmAccountRow = {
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
};

export function FirmAccountsPanel({
  accounts,
  companies,
}: {
  accounts: FirmAccountRow[];
  companies: { id: string; name: string; slug: string }[];
}) {
  const [status, setStatus] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const run = async (fn: () => Promise<void>, message: string) => {
    setBusy(true);
    setStatus(null);
    try {
      await fn();
      setStatus(message);
    } catch (err) {
      setStatus(
        `Error: ${err instanceof Error ? err.message : "Operation failed."}`
      );
    } finally {
      setBusy(false);
    }
  };

  const withoutAccounts = companies.filter(
    (c) => !accounts.some((a) => a.company_id === c.id)
  );

  return (
    <Card className="border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <ShieldCheck className="size-5 text-brand-green" aria-hidden="true" />
            Prop Firm Portal Accounts ({accounts.length})
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            One account per firm. Temporary passwords are issued through the
            secure server-side provisioning process and force a password change
            at first sign-in.
          </p>
        </div>
        {status && (
          <p
            role="status"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
          >
            {status}
          </p>
        )}
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2 pr-3 font-medium">Firm</th>
              <th className="py-2 pr-3 font-medium">Username</th>
              <th className="py-2 pr-3 font-medium">Account</th>
              <th className="py-2 pr-3 font-medium">Last sign in</th>
              <th className="py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {accounts.map((a) => (
              <tr key={a.id}>
                <td className="py-2.5 pr-3 font-medium text-slate-900">
                  {a.company_name}
                </td>
                <td className="py-2.5 pr-3 text-slate-700">{a.username}</td>
                <td className="py-2.5 pr-3">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      a.active
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {a.active ? "Active" : "Disabled"}
                  </span>
                  {a.locked_until && new Date(a.locked_until) > new Date() && (
                    <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">
                      Temporarily locked
                    </span>
                  )}
                  {a.must_change_password && (
                    <span className="ml-2 text-[11px] text-slate-500">
                      Password change required
                    </span>
                  )}
                </td>
                <td className="py-2.5 pr-3 text-slate-600">
                  {a.last_login_at
                    ? new Date(a.last_login_at).toLocaleString("en-IN")
                    : "—"}
                </td>
                <td className="py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => {
                            const fd = new FormData();
                            fd.set("firm_user_id", a.id);
                            return adminResetFirmPasswordAction(fd);
                          },
                          `Temporary password reset for ${a.username}. Retrieve it via the secure provisioning CLI.`
                        )
                      }
                    >
                      Reset password
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => {
                            const fd = new FormData();
                            fd.set("firm_user_id", a.id);
                            return adminUnlockFirmAccountAction(fd);
                          },
                          `Unlocked ${a.username}.`
                        )
                      }
                    >
                      Unlock
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => {
                            const fd = new FormData();
                            fd.set("firm_user_id", a.id);
                            fd.set("active", a.active ? "false" : "true");
                            return adminSetFirmAccountActiveAction(fd);
                          },
                          `${a.active ? "Disabled" : "Enabled"} ${a.username}.`
                        )
                      }
                    >
                      {a.active ? "Disable" : "Enable"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {withoutAccounts.length > 0 && (
        <form
          className="mt-5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
          action={(fd) =>
            void run(
              async () => {
                await adminCreateFirmAccountAction(fd);
              },
              "Firm account provisioned. Retrieve the one-time password via the secure provisioning CLI."
            )
          }
        >
          <div className="space-y-1">
            <label htmlFor="new-account-company" className="text-xs font-medium text-slate-700">
              Firm without an account
            </label>
            <select
              id="new-account-company"
              name="company_id"
              required
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
            >
              {withoutAccounts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.slug})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="new-account-username" className="text-xs font-medium text-slate-700">
              Username
            </label>
            <Input
              id="new-account-username"
              name="username"
              required
              placeholder="firm-slug"
              className="h-9 w-48 bg-white text-xs"
            />
          </div>
          <Button type="submit" size="sm" disabled={busy}>
            Provision account
          </Button>
        </form>
      )}
    </Card>
  );
}
