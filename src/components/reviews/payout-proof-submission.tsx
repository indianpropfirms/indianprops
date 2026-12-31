"use client";

import * as React from "react";
import { useActionState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { submitPayoutProofAction } from "@/app/reviews/actions";
import {
  initialReviewState,
  type ReviewActionState,
} from "@/lib/review-action-types";
import { ReviewSignInButton } from "@/components/reviews/sign-in-button";

type FirmOption = { id: string; name: string };
type ProgrammeOption = { id: string; programme_name: string };

type Props = {
  signedIn: boolean;
  callbackURL?: string;
  companies?: FirmOption[];
  companyId?: string;
  companyName?: string;
  programmes?: ProgrammeOption[];
};

export function PayoutProofSubmission({
  signedIn,
  callbackURL = "/reviews",
  companies = [],
  companyId,
  companyName,
  programmes = [],
}: Props) {
  const [uploadNote, setUploadNote] = React.useState<string | null>(null);

  const [state, formAction, isPending] = useActionState(
    async (
      prev: ReviewActionState,
      formData: FormData
    ): Promise<ReviewActionState> => {
      const result = await submitPayoutProofAction(prev, formData);
      const screenshot = formData.get("screenshot");
      if (result.status === "success" && result.payoutId && screenshot instanceof File && screenshot.size > 0) {
        const uploadData = new FormData();
        uploadData.set("payout_report_id", result.payoutId);
        uploadData.set("file", screenshot);
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: uploadData,
          });
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setUploadNote(
            res.ok
              ? "Private evidence uploaded."
              : (data.error ?? "Evidence could not be uploaded; your report was saved.")
          );
        } catch {
          setUploadNote("Evidence could not be uploaded; your report was saved.");
        }
      }
      return result;
    },
    initialReviewState
  );

  return (
    <Card>
      <div className="p-6 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          Submit a Payout Proof Report
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Share your payout experience. Personal, payment, and transaction details
          are kept private. Reports are reviewed before any public display.
        </p>
      </div>
      <div className="p-6">
        {!signedIn ? (
          <div className="text-center py-6">
            <p className="text-sm text-slate-600 mb-4">
              Sign in with Google to submit a payout proof report.
            </p>
            <ReviewSignInButton callbackURL={callbackURL} />
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            {companyId ? (
              <>
                <input type="hidden" name="company_id" value={companyId} />
                <p className="text-sm font-medium text-slate-800">
                  {companyName ?? "Selected firm"}
                </p>
              </>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Firm</label>
                <select
                  name="company_id"
                  required
                  defaultValue=""
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="" disabled>Select a firm</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            {programmes.length > 0 ? (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Programme (Optional)
                </label>
                <select
                  name="programme_id"
                  defaultValue=""
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Not specified</option>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>{p.programme_name}</option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Account Size (INR)
                </label>
                <input
                  type="number"
                  name="account_size"
                  min="1"
                  step="0.01"
                  required
                  placeholder="e.g. 100000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Payout Amount (INR)
                </label>
                <input
                  type="number"
                  name="payout_amount"
                  min="0"
                  step="0.01"
                  required
                  placeholder="e.g. 5000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Payout Date
                </label>
                <input
                  type="date"
                  name="payout_date"
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Processing Days (Optional)
                </label>
                <input
                  type="number"
                  name="processing_days"
                  min="0"
                  max="3650"
                  placeholder="e.g. 3"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Payment Method (Optional)
                </label>
                <select
                  name="payment_method"
                  defaultValue=""
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Not disclosed</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Screenshot (Optional, &lt; 500 KB, JPG / PNG / WebP)
                </label>
                <input
                  type="file"
                  name="screenshot"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] ?? null;
                    if (selected && selected.size >= 500000) {
                      setUploadNote("File size must be less than 500 KB.");
                      e.target.value = "";
                    } else {
                      setUploadNote(null);
                    }
                  }}
                  className="w-full text-xs text-slate-600 file:mr-2 file:rounded-md file:border file:border-slate-200 file:bg-white file:px-2 file:py-1 file:text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Notes (Optional — do not include account numbers or personal IDs)
              </label>
              <textarea
                name="notes"
                rows={2}
                maxLength={1000}
                placeholder="Any context for our moderators"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input type="checkbox" name="consent_confirmed" value="true" required className="mt-0.5" />
              <span>
                I confirm this payout report is accurate and consent to its review
                by IndianProps. I understand personal and payment details will not
                be published.
              </span>
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input type="checkbox" name="publish_publicly" value="true" className="mt-0.5" />
              <span>
                Request public display of the privacy-safe summary if approved.
              </span>
            </label>

            {state.status === "error" ? (
              <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                {state.message}
              </p>
            ) : null}
            {state.status === "success" ? (
              <p className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                {state.message}
              </p>
            ) : null}
            {uploadNote ? (
              <p className="text-xs text-slate-600">{uploadNote}</p>
            ) : null}

            <Button
              type="submit"
              disabled={isPending}
              className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
            >
              {isPending ? "Submitting…" : "Submit Payout Proof"}
            </Button>
          </form>
        )}
      </div>
    </Card>
  );
}
