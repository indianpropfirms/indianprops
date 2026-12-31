"use client";

import * as React from "react";
import { getBackend } from "@/lib/backend-client";

type ClientUser = {
  id: string;
  name?: string;
  email?: string;
};

/**
 * Direct client-side session access for components rendered inside dynamic
 * server holes, where a layout-level React context provider may not be present.
 */
export function useClientAuth() {
  const [user, setUser] = React.useState<ClientUser | null>(null);

  React.useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data } = await getBackend().auth.getSession();
        if (!active) return;
        const sessionUser = data.session?.user;
        setUser(
          sessionUser
            ? {
                id: sessionUser.id,
                name: sessionUser.name,
                email: sessionUser.email,
              }
            : null
        );
      } catch {
        if (active) setUser(null);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signInWithGoogle = React.useCallback(async (callbackURL?: string) => {
    const { data, error } = await getBackend().auth.signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}${callbackURL ?? "/"}`,
    });
    if (error || !data?.url) {
      throw new Error("Could not start sign-in.");
    }
    window.location.assign(data.url);
  }, []);

  return { user, signInWithGoogle };
}
