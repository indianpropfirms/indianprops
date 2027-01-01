"use client";

import * as React from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { updateDisplayNameAction } from "@/app/reviews/actions";
import {
  type ReviewActionState,
  initialReviewState,
} from "@/lib/review-action-types";

export function DisplayNameForm({
  currentName,
}: {
  currentName: string;
}) {
  const [state, formAction, isPending] = useActionState(
    updateDisplayNameAction,
    initialReviewState
  );

  return (
    <form action={formAction} className="space-y-2">
      <label className="block text-xs font-medium text-slate-700">
        Public display name
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          name="display_name"
          defaultValue={currentName}
          required
          minLength={2}
          maxLength={60}
          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        />
        <Button
          type="submit"
          disabled={isPending}
          className="bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
        >
          {isPending ? "Saving…" : "Save"}
        </Button>
      </div>
      {state.status === "error" ? (
        <p className="text-xs text-rose-700">{state.message}</p>
      ) : null}
      {state.status === "success" ? (
        <p className="text-xs text-brand-green">{state.message}</p>
      ) : null}
      <p className="text-[11px] text-slate-400">
        Your email address is never shown publicly.
      </p>
    </form>
  );
}
