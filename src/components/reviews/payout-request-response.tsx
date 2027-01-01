"use client";

import * as React from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { respondToPayoutRequestAction } from "@/app/reviews/actions";
import {
  type ReviewActionState,
  initialReviewState,
} from "@/lib/review-action-types";

export function PayoutRequestResponse({
  payoutId,
  moderatorRequestNote,
}: {
  payoutId: string;
  moderatorRequestNote: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    respondToPayoutRequestAction,
    initialReviewState
  );

  return (
    <form action={formAction} className="mt-3 space-y-2">
      <input type="hidden" name="payout_id" value={payoutId} />
      {moderatorRequestNote ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          IndianProps needs more information: {moderatorRequestNote}
        </p>
      ) : null}
      <textarea
        name="response_note"
        rows={2}
        required
        minLength={5}
        maxLength={2000}
        placeholder="Add the requested details for our moderators"
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
      />
      {state.status === "error" ? (
        <p className="text-xs text-rose-700">{state.message}</p>
      ) : null}
      {state.status === "success" ? (
        <p className="text-xs text-brand-green">{state.message}</p>
      ) : null}
      <Button
        type="submit"
        disabled={isPending}
        className="w-full bg-navy text-xs font-semibold text-white hover:bg-slate-800"
      >
        {isPending ? "Sending…" : "Send Response"}
      </Button>
    </form>
  );
}
