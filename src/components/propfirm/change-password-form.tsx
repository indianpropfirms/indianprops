"use client";

import * as React from "react";
import { useActionState } from "react";
import { firmChangePasswordAction, type AuthFormState } from "@/app/propfirm/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: AuthFormState = { error: null };

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(
    firmChangePasswordAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="current_password" className="text-sm font-medium text-slate-800">
          Temporary / current password
        </label>
        <Input
          id="current_password"
          name="current_password"
          type="password"
          autoComplete="current-password"
          required
          className="h-11"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="new_password" className="text-sm font-medium text-slate-800">
          New password
        </label>
        <Input
          id="new_password"
          name="new_password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          className="h-11"
        />
        <p className="text-xs text-slate-500">
          At least 10 characters, including uppercase, lowercase, a number and a
          symbol.
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="confirm_password" className="text-sm font-medium text-slate-800">
          Confirm new password
        </label>
        <Input
          id="confirm_password"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          className="h-11"
        />
      </div>

      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {state.error}
        </p>
      )}

      <Button
        type="submit"
        disabled={pending}
        className="h-11 w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
      >
        {pending ? "Updating…" : "Set New Password & Continue"}
      </Button>
    </form>
  );
}
