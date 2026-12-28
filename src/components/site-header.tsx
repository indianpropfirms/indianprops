"use client";

import * as React from "react";
import Link from "next/link";
import { LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { SignInDialog } from "@/components/sign-in-dialog";
import { useAuth } from "@/components/auth-provider";
import { ComingSoonButton, ComingSoonLink } from "@/components/coming-soon-provider";
import { navigation } from "@/lib/content";
import { cn } from "cn";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [signInOpen, setSignInOpen] = React.useState(false);
  const { user, loading, signOut } = useAuth();

  const accountLabel = user?.name || user?.email || "Account";

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo variant="light" />

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {navigation.map((item) =>
            "href" in item ? (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-md px-3 py-2 text-[0.85rem] font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
              >
                {item.label}
              </Link>
            ) : (
              <ComingSoonLink
                key={item.label}
                feature={item.feature}
                className="rounded-md px-3 py-2 text-[0.85rem] font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
              >
                {item.label}
              </ComingSoonLink>
            )
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <span
                title={user.email ?? accountLabel}
                className="max-w-40 truncate rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200"
              >
                {accountLabel}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => void signOut()}
                className="h-9 px-3 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                disabled={loading}
                onClick={() => setSignInOpen(true)}
                className="h-9 px-4 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
              >
                Sign In
              </Button>
              <ComingSoonButton
                feature="Join Free"
                size="lg"
                className="h-9 bg-brand-green px-4 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                Join Free
              </ComingSoonButton>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex size-10 items-center justify-center rounded-lg border border-white/15 text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green lg:hidden"
        >
          {menuOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        id="mobile-navigation"
        hidden={!menuOpen}
        className={cn(
          "border-t border-white/10 bg-navy lg:hidden",
          menuOpen && "shadow-xl"
        )}
      >
        <nav
          aria-label="Mobile navigation"
          className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
        >
          {navigation.map((item) =>
            "href" in item ? (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </Link>
            ) : (
              <ComingSoonLink
                key={item.label}
                feature={item.feature}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </ComingSoonLink>
            )
          )}
          <div className="mt-3 flex gap-2 border-t border-white/10 pt-4">
            {user ? (
              <>
                <span className="flex min-w-0 flex-1 items-center truncate rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200">
                  {accountLabel}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                  className="h-10 border-white/20 bg-transparent px-4 text-sm font-medium text-white hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={loading}
                  onClick={() => {
                    setMenuOpen(false);
                    setSignInOpen(true);
                  }}
                  className="h-10 flex-1 border-white/20 bg-transparent text-sm font-medium text-white hover:bg-white/10 hover:text-white"
                >
                  Sign In
                </Button>
                <ComingSoonButton
                  feature="Join Free"
                  size="lg"
                  onClick={() => setMenuOpen(false)}
                  className="h-10 flex-1 bg-brand-green text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  Join Free
                </ComingSoonButton>
              </>
            )}
          </div>
        </nav>
      </div>

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
    </header>
  );
}
