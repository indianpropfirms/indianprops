"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CompareError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Compare page error:", error);
  }, [error]);

  return (
    <div className="bg-slate-50 py-16">
      <div className="mx-auto max-w-xl px-4 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">
          Unable to load the comparison data
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          We couldn&apos;t fetch live firm records right now. Please try again.
        </p>
        <Button
          type="button"
          onClick={retry}
          className="mt-5 bg-navy text-white hover:bg-[#0f1c33]"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
