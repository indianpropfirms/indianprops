"use client";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";

export function ReviewSignInButton({
  callbackURL = "/reviews",
}: {
  callbackURL?: string;
}) {
  const { signInWithGoogle } = useAuth();

  return (
    <Button
      type="button"
      onClick={() => void signInWithGoogle(callbackURL)}
      className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
    >
      Continue with Google
    </Button>
  );
}
