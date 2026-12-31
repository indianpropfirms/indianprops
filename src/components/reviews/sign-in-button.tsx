"use client";

import { Button } from "@/components/ui/button";
import { useClientAuth } from "@/components/reviews/use-client-auth";

export function ReviewSignInButton({
  callbackURL = "/reviews",
}: {
  callbackURL?: string;
}) {
  const { signInWithGoogle } = useClientAuth();

  return (
    <Button
      type="button"
      onClick={() => void signInWithGoogle(callbackURL).catch(() => {})}
      className="w-full bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
    >
      Continue with Google
    </Button>
  );
}
