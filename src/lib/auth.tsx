"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "./supabase/client";

interface AuthResult {
  error: string | null;
  needsConfirmation?: boolean;
}

interface AuthContextValue {
  configured: boolean;
  user: User | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data, error }: { data: { session: Session | null }; error: unknown }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setError(error ? "Your session could not be restored. Please sign in again." : null);
      setLoading(false);
    }).catch(() => {
      if (!active) return;
      setError("Sign-in service is unavailable. You can still try guest mode.");
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        setUser(session?.user ?? null);
        setError(null);
        setLoading(false);
      },
    );

    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      user,
      loading,
      error,
      async signIn(email, password) {
        const supabase = getSupabase();
        if (!supabase) return { error: "Auth not configured" };
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error?.message ?? null };
      },
      async signUp(email, password) {
        const supabase = getSupabase();
        if (!supabase) return { error: "Auth not configured" };
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) return { error: error.message };
        // When email confirmation is on, no session is returned yet.
        return { error: null, needsConfirmation: !data.session };
      },
      async signInWithGoogle() {
        const supabase = getSupabase();
        if (!supabase) return { error: "Auth not configured" };
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        return { error: error?.message ?? null };
      },
      async signOut() {
        const result = await getSupabase()?.auth.signOut({ scope: "local" });
        if (result?.error) return { error: "Sign out failed. Please try again." };
        setUser(null);
        return { error: null };
      },
      async resetPassword(email) {
        const supabase = getSupabase();
        if (!supabase) return { error: "Auth not configured" };
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${redirectTo}?next=/reset-password` });
        return { error: error?.message ?? null };
      },
      async updatePassword(password) {
        const supabase = getSupabase();
        if (!supabase) return { error: "Auth not configured" };
        const { error } = await supabase.auth.updateUser({ password });
        return { error: error?.message ?? null };
      },
    }),
    [user, loading, error, redirectTo],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
