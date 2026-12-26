import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { neon, requireNeon } from "@/lib/neon";

export interface User {
  id: string;
  email: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Emails a sign-in link that comes back to `next`. */
  sendLink: (email: string, next: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Only paths on this site. Anything else could send someone elsewhere after sign-in. */
export function safePath(next: string | null): string {
  if (!next) return "/flows";
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin && next.startsWith("/") ? url.pathname + url.search : "/flows";
  } catch {
    return "/flows";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(neon !== null);

  useEffect(() => {
    if (!neon) return;
    let current = true;
    // Also completes a magic-link sign-in when the page was opened from one.
    neon.auth.getSession()
      .then(({ data }) => {
        if (current && data?.user) setUser({ id: data.user.id, email: data.user.email });
      })
      .catch(() => undefined)
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  const sendLink = useCallback(async (email: string, next: string) => {
    const { origin } = window.location;
    const { error } = await requireNeon().auth.signIn.magicLink({
      email,
      callbackURL: `${origin}${safePath(next)}`,
      errorCallbackURL: `${origin}/sign-in?next=${encodeURIComponent(safePath(next))}`,
    });
    if (error) throw new Error(error.message || "We couldn't send the link.");
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await requireNeon().auth.signOut();
    if (error) throw new Error(error.message || "We couldn't sign you out.");
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, sendLink, signOut }), [user, loading, sendLink, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error("useAuth needs an AuthProvider above it");
  return state;
}
