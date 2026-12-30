"use client";

import * as React from "react";
import { getBackend } from "@/lib/backend-client";

type AuthUser = {
  id: string;
  name?: string;
  email?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: (callbackURL?: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;

    const loadSession = async () => {
      try {
        const { data, error: sessionError } =
          await getBackend().auth.getSession();
        if (!active) return;
        if (sessionError) {
          setError("Could not check your sign-in status. Please try again.");
        } else {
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
        }
        setLoading(false);
      } catch {
        if (active) {
          setError("Sign-in is not configured for this build.");
          setLoading(false);
        }
      }
    };

    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  const signInWithGoogle = React.useCallback(
    async (callbackURL?: string) => {
      setError(null);
      try {
        const { data, error: signInError } =
          await getBackend().auth.signIn.social({
            provider: "google",
            callbackURL: `${window.location.origin}${callbackURL ?? "/"}`,
          });
        if (signInError || !data?.url) {
          setError(
            signInError?.code === "PROVIDER_NOT_FOUND"
              ? "Google sign-in is not enabled yet. Please try again later."
              : "Could not start Google sign-in. Please try again."
          );
          return;
        }
        window.location.assign(data.url);
      } catch {
        setError("Could not start Google sign-in. Please try again.");
      }
    },
    []
  );

  const signOut = React.useCallback(async () => {
    setError(null);
    try {
      const { error: signOutError } = await getBackend().auth.signOut();
      if (signOutError) {
        setError("Could not sign out. Please try again.");
        return;
      }
      setUser(null);
    } catch {
      setError("Could not sign out. Please try again.");
    }
  }, []);

  const clearError = React.useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{ user, loading, error, signInWithGoogle, signOut, clearError }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
