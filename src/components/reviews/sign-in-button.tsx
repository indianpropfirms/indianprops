"use client";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";

export function ReviewSignInButton() {
  const { signInWithGoogle } = useAuth();

  return (
    <Button
      type="button"
      onClick={() => void signInWithGoogle("/reviews")}
      className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
    >
      Continue with Google
    </Button>
  );
}
