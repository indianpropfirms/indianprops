"use client";

import * as React from "react";
import { useActionState } from "react";
import { LockKeyhole, User } from "lucide-react";
import { firmLoginAction, type AuthFormState } from "@/app/propfirm/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: AuthFormState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    firmLoginAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="firm-username" className="text-sm font-medium text-slate-800">
          Username
        </label>
        <div className="relative">
          <User
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            id="firm-username"
            name="username"
            autoComplete="username"
            required
            maxLength={60}
            placeholder="Your firm username"
            className="h-11 pl-10"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="firm-password" className="text-sm font-medium text-slate-800">
          Password
        </label>
        <div className="relative">
          <LockKeyhole
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            id="firm-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
            placeholder="Enter your password"
            className="h-11 pl-10"
          />
        </div>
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
        {pending ? "Signing in…" : "Sign in to Firm Portal"}
      </Button>

      <p className="text-center text-xs text-slate-500">
        Firm accounts are provisioned by IndianProps administrators only.
      </p>
    </form>
  );
}
