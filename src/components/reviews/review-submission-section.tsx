"use client";

import * as React from "react";
import { useAuth } from "@/components/auth-provider";
import { Card } from "@/components/ui/card";
import { ReviewForm } from "@/components/reviews/review-form";

type ReviewSubmissionSectionProps = {
  companyId: string;
  slug: string;
};

export function ReviewSubmissionSection({
  companyId,
  slug,
}: ReviewSubmissionSectionProps) {
  const { user, signInWithGoogle } = useAuth();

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
          <ReviewForm companyId={companyId} userId={user.id} />
        ) : (
          <div className="text-center py-8">
            <p className="text-sm text-slate-600 mb-4">
              Sign in to write a review of this firm.
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle("/firms/" + slug)}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              Sign in with Google
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}
