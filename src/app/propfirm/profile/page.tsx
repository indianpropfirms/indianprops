import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { PortalShell } from "@/components/propfirm/portal-shell";
import { requireFirmDashboardSession } from "@/lib/firm-auth";
import { getFirmProfileData } from "@/lib/propfirm-data";
import { getFirmChangeRequests } from "@/lib/propfirm-data";
import {
  profileChangesAction,
  contactChangesAction,
} from "@/app/propfirm/management-actions";
import { BUSINESS_MODELS, TRADING_ENVIRONMENTS } from "@/lib/portal-validation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Mail,
  Phone,
  Globe,
  UserCircle,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Firm Profile | IndianProps Firm Portal",
  robots: { index: false, follow: false },
};

export const instant = false;

type SearchParams = Promise<{ portal_status?: string; portal_message?: string }>;

function FeedbackBanner({ status, message }: { status: string; message: string }) {
  const isError = status === "error";
  return (
    <div
      className={`rounded-lg border p-3 text-xs ${
        isError
          ? "border-red-100 bg-red-50 text-red-900"
          : "border-emerald-100 bg-emerald-50 text-emerald-900"
      }`}
    >
      {message}
    </div>
  );
}

export default async function FirmProfilePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const session = await requireFirmDashboardSession();
  const sp = await searchParams;
  const { company, contacts } = await getFirmProfileData(
    session.companyId
  );
  const pending = await getFirmChangeRequests(session.companyId);
  const pendingProfile = pending.filter(
    (r) => r.entity_type === "company" && r.status === "Pending"
  );
  const pendingContacts = pending.filter(
    (r) => r.entity_type === "company_contact" && r.status === "Pending"
  );

  return (
    <PortalShell session={session}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Firm Profile</h1>
            <p className="mt-1 text-sm text-slate-600">
              Update your firm&apos;s public listing information. Submitted
              changes are reviewed by IndianProps before publishing. Leave a
              field blank to keep its current value.
            </p>
          </div>
          <Link
            href={`/firms/${session.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            View public profile
          </Link>
        </div>

        {(sp.portal_status || sp.portal_message) && (
          <FeedbackBanner
            status={sp.portal_status ?? "success"}
            message={sp.portal_message ?? ""}
          />
        )}

        <form action={profileChangesAction} className="space-y-6">
          <Card>
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Company details
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Core company information shown on your public profile.
              </p>
            </div>
            <div className="p-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Firm name
                  </label>
                  <Input
                    name="name"
                    defaultValue={company.name}
                    required
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Brand name
                  </label>
                  <Input
                    name="brand_name"
                    defaultValue={company.brand_name}
                    required
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Company slug
                  </label>
                  <Input
                    name="slug"
                    defaultValue={company.slug}
                    readOnly
                    className="h-9 bg-slate-50 text-xs text-slate-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Business model
                  </label>
                  <select
                    name="business_model"
                    defaultValue={company.business_model}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    {BUSINESS_MODELS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Trading environment
                  </label>
                  <select
                    name="trading_environment"
                    defaultValue={company.trading_environment}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    {TRADING_ENVIRONMENTS.map((e) => (
                      <option key={e} value={e}>{e}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Logo URL
                  </label>
                  <Input
                    name="logo_url"
                    defaultValue={company.logo_url ?? ""}
                    placeholder="https://example.com/logo.png"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Official website
                  </label>
                  <Input
                    name="official_website"
                    defaultValue={company.official_website ?? ""}
                    placeholder="https://propatrade.com"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Legal entity name
                  </label>
                  <Input
                    name="legal_entity_name"
                    defaultValue={company.legal_entity_name ?? ""}
                    placeholder="PropaTrade Pvt Ltd"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <label className="text-xs font-medium text-slate-700">
                    CIN / GSTIN
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      name="cin"
                      defaultValue={company.cin ?? ""}
                      placeholder="CIN"
                      className="h-9 bg-white text-xs"
                    />
                    <Input
                      name="gstin"
                      defaultValue={company.gstin ?? ""}
                      placeholder="GSTIN"
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-700">
                    Year established
                  </label>
                  <Input
                    type="number"
                    name="founded_year"
                    defaultValue={String(company.founded_year ?? "")}
                    min="1900"
                    max="2100"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-medium text-slate-700">
                    Company description
                  </label>
                  <textarea
                    name="company_description"
                    defaultValue={company.company_description ?? ""}
                    placeholder="Describe your firm&apos;s background and what you offer."
                    className="h-32 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  />
                </div>
              </div>
            </div>
          </Card>
          <Button type="submit" className="h-11 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]">
            Submit profile changes
          </Button>
        </form>

        {/* Contact points */}
        <Card className="mt-4">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Contact points
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Email, phone and support links published on your firm profile.
            </p>
          </div>
          <div className="p-6">
            {contacts.length > 0 ? (
              <div className="space-y-3">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500">
                        {c.contact_type === "email" ? (
                          <Mail size={2} />
                        ) : c.contact_type === "phone" ? (
                          <Phone size={2} />
                        ) : c.contact_type === "support_url" ? (
                          <Globe size={2} />
                        ) : c.contact_type === "twitter" ||
                          c.contact_type === "instagram" ||
                          c.contact_type === "linkedin" ? (
                          <Globe size={2} />
                        ) : (
                          <UserCircle size={2} />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {c.label || c.contact_type}
                        </p>
                        <p className="text-xs text-slate-600">{c.contact_value}</p>
                      </div>
                    </div>
                    <form action={contactChangesAction}>
                      <input type="hidden" name="contact_id" value={c.id} />
                      <input type="hidden" name="delete" value="true" />
                      <Button type="submit" size="sm" variant="outline">
                        Remove
                      </Button>
                    </form>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No contact points added yet.</p>
            )}

            <Separator className="my-4" />

            <form action={contactChangesAction} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Type
                  </label>
                  <select
                    name="contact_type"
                    defaultValue="email"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:ring-2 focus:ring-brand-green/50 focus:border-brand-green"
                  >
                    {["email", "phone", "support_url", "twitter", "instagram", "linkedin", "other"].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-700">
                    Value
                  </label>
                  <Input
                    name="contact_value"
                    placeholder="support@example.com"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Label
                  </label>
                  <Input
                    name="label"
                    placeholder="Support email"
                    className="h-9 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Source URL
                  </label>
                  <Input
                    name="source_url"
                    placeholder="https://example.com/contact"
                    className="h-9 bg-white text-xs"
                  />
                </div>
              </div>
              <Button type="submit" size="sm" className="h-9">
                Add contact
              </Button>
            </form>
          </div>
        </Card>

        {(pendingProfile.length > 0 || pendingContacts.length > 0) && (
          <Card className="mt-6 border-slate-200 bg-white">
            <div className="p-4 border-b border-slate-50">
              <h2 className="text-sm font-semibold text-slate-900">
                Your pending profile submissions
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                These changes await IndianProps approval before going public.
              </p>
            </div>
            <div className="p-4">
              {pendingProfile.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Profile changes
                  </h3>
                  <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                    {pendingProfile.map((r) => (
                      <li key={r.id}>
                        {r.action} &middot;{" "}
                        {new Date(r.created_at).toLocaleString("en-IN")}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {pendingContacts.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Contact changes
                  </h3>
                  <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                    {pendingContacts.map((r) => (
                      <li key={r.id}>
                        {r.action} &middot;{" "}
                        {new Date(r.created_at).toLocaleString("en-IN")}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
    </PortalShell>
  );
}
