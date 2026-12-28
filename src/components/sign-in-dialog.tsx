"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/components/auth-provider";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.95-2.91l-3.88-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.29a12 12 0 0 0 0 10.78l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.98 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function SignInDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { signInWithGoogle, error, clearError } = useAuth();
  const [signingIn, setSigningIn] = React.useState(false);

  async function handleSignIn() {
    setSigningIn(true);
    await signInWithGoogle();
    setSigningIn(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) clearError();
        onOpenChange(isOpen);
      }}
    >
      <DialogContent className="max-w-sm gap-0 p-6 sm:p-7">
        <DialogHeader className="gap-3">
          <div className="space-y-2">
            <DialogTitle className="text-xl font-semibold tracking-tight text-navy">
              Sign in to IndianProps
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Continue with your Google account.
            </DialogDescription>
          </div>
        </DialogHeader>

        <Button
          type="button"
          size="lg"
          disabled={signingIn}
          onClick={handleSignIn}
          className="mt-6 h-11 w-full border border-border bg-white text-sm font-semibold text-navy shadow-xs hover:bg-muted"
        >
          {signingIn ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <GoogleIcon />
          )}
          {signingIn ? "Redirecting to Google…" : "Continue with Google"}
        </Button>

        {error && (
          <p
            role="alert"
            className="mt-3 text-center text-xs text-destructive"
          >
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
