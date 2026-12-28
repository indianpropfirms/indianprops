"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "cn";

type ComingSoonContextValue = {
  open: (feature: string) => void;
};

const ComingSoonContext = React.createContext<ComingSoonContextValue | null>(
  null
);

export function ComingSoonProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [feature, setFeature] = React.useState<string | null>(null);

  const open = React.useCallback((name: string) => setFeature(name), []);
  const close = React.useCallback(() => setFeature(null), []);

  return (
    <ComingSoonContext.Provider value={{ open }}>
      {children}
      <Dialog open={feature !== null} onOpenChange={(isOpen) => !isOpen && close()}>
        <DialogContent className="max-w-md gap-0 p-6 sm:p-7">
          <DialogHeader className="gap-4">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand-green-soft text-brand-green">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <DialogTitle className="text-xl font-semibold tracking-tight text-navy">
                Coming Soon
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                {feature ? (
                  <>
                    <span className="font-medium text-foreground">
                      {feature}
                    </span>{" "}
                    is not available on this landing page yet. We&apos;re
                    building it as part of IndianProps.
                  </>
                ) : (
                  "This feature is coming soon to IndianProps."
                )}
              </DialogDescription>
            </div>
          </DialogHeader>
          <DialogFooter className="mt-6 border-t pt-4">
            <Button
              type="button"
              onClick={close}
              size="lg"
              className="h-10 px-5"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ComingSoonContext.Provider>
  );
}

export function useComingSoon(): ComingSoonContextValue {
  const context = React.useContext(ComingSoonContext);
  if (!context) {
    throw new Error("useComingSoon must be used within a ComingSoonProvider");
  }
  return context;
}

export function ComingSoonButton({
  feature,
  onClick,
  ...props
}: React.ComponentProps<typeof Button> & { feature: string }) {
  const { open } = useComingSoon();
  return (
    <Button
      type="button"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) open(feature);
      }}
      {...props}
    />
  );
}

export function ComingSoonLink({
  feature,
  className,
  children,
  onClick,
}: {
  feature: string;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  const { open } = useComingSoon();
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        open(feature);
      }}
      className={cn(
        "cursor-pointer text-left transition-colors hover:text-brand-green focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green",
        className
      )}
    >
      {children}
    </button>
  );
}
