"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { ReviewForm } from "@/components/reviews/review-form";
import { useClientAuth } from "@/components/reviews/use-client-auth";

type ReviewSubmissionSectionProps = {
  companyId: string;
  slug: string;
};

export function ReviewSubmissionSection({
  companyId,
  slug,
}: ReviewSubmissionSectionProps) {
  const { user, signInWithGoogle } = useClientAuth();
  const [signInError, setSignInError] = React.useState<string | null>(null);

  return (
    <Card>
      <div className="p-6 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">
          Share Your Experience
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Help other traders by submitting your review of this firm.
        </p>
      </div>
      <div className="p-6">
        {user ? (
          <ReviewForm companyId={companyId} />
        ) : (
          <div className="text-center py-8">
            <p className="text-sm text-slate-600 mb-4">
              Sign in to write a review of this firm.
            </p>
            <button
              type="button"
              onClick={() =>
                void signInWithGoogle(`/firms/${slug}`).catch(() =>
                  setSignInError("Could not start sign-in. Please try again.")
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-brand-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              Sign in with Google
            </button>
            {signInError ? (
              <p className="mt-3 text-xs text-rose-700">{signInError}</p>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}
