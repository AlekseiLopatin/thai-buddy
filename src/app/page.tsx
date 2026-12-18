"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { useAuth } from "@/lib/auth";
import ThemeToggle from "@/components/ThemeToggle";
import GenderChoice from "@/components/GenderChoice";
import { Gender } from "@/lib/types";

export default function Home() {
  const { configured, user } = useAuth();
  const { guestMode } = useProgress();
  return user || (configured && !guestMode) ? <CloudHome /> : <LocalHome />;
}

/* ============================ local-only mode ============================ */

function LocalHome() {
  const { state, hydrated, setName, setGender, setPlacement, openSignIn, legacyAvailable, restoreLegacy } = useProgress();
  const { configured } = useAuth();
  const [draft, setDraft] = useState("");
  const [gender, setGenderLocal] = useState<Gender>("female");
  const router = useRouter();

  useEffect(() => {
    if (hydrated && state.name && state.placed) router.replace("/learn");
  }, [hydrated, state.name, state.placed, router]);

  if (!hydrated) return <Splash subtitle="Loading…" />;

  if (!state.name) {
    return (
      <Splash>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) {
              setGender(gender);
              setName(draft);
            }
          }}
          className="flex w-full flex-col gap-3"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Pick a display name"
            className="w-full rounded-2xl border-2 border-line px-4 py-3 text-center text-lg outline-none focus:border-brand"
            maxLength={20}
            autoFocus
          />
          <GenderChoice value={gender} onChange={setGenderLocal} />
          <BigButton type="submit" disabled={!draft.trim()}>
            Get started
          </BigButton>
          <p className="text-xs text-muted">Your progress is saved on this device.</p>
          {configured && <button type="button" className="text-sm underline" onClick={openSignIn}>Sign in instead</button>}
          {legacyAvailable && <button type="button" className="text-sm underline" onClick={() => {
            if (confirm("Restore earlier browser progress? Only continue if this data belongs to you.")) restoreLegacy();
          }}>Restore earlier browser progress</button>}
        </form>
      </Splash>
    );
  }

  return <Placement subtitle={`Welcome, ${state.name}! 🎉`} onSkip={() => setPlacement(1)} />;
}

/* ============================ Supabase mode ============================ */

function CloudHome() {
  const { user, loading } = useAuth();
  const { state, synced, username, setPlacement } = useProgress();
  const router = useRouter();

  useEffect(() => {
    if (user && synced && username && state.placed) router.replace("/learn");
  }, [user, synced, username, state.placed, router]);

  if (loading || (user && !synced)) return <Splash subtitle="Loading…" />;
  if (!user) return <AuthScreen />;
  if (!username) return <UsernameSetup />;
  if (!state.placed)
    return <Placement subtitle="Find your starting point" onSkip={() => setPlacement(1)} />;
  return <Splash subtitle="Loading…" />;
}

function AuthScreen() {
  const { signIn, signUp, signInWithGoogle, resetPassword, error: sessionError } = useAuth();
  const { startGuest, state } = useProgress();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Surface any error passed back from the OAuth/email callback.
  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get("auth_error");
    if (e) setError(e);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setBusy(true);
    try {
      const res = mode === "in" ? await signIn(email, password) : await signUp(email, password);
      if (res.error) setError(res.error);
      else if (res.needsConfirmation) setMsg("Check your email to confirm your account, then sign in.");
    } catch { setError("Sign-in service is unavailable. Please try again."); }
    finally { setBusy(false); }
  }

  return (
    <Splash subtitle={mode === "in" ? "Welcome back!" : "Create your account"}>
      {/* clear Sign in / Create account tabs */}
      <div className="flex w-full rounded-2xl border-2 border-line p-1">
        <button
          onClick={() => {
            setMode("in");
            setError(null);
            setMsg(null);
          }}
          className={`flex-1 rounded-xl py-2 text-sm font-extrabold transition ${
            mode === "in" ? "bg-brand text-on-accent" : "text-muted"
          }`}
        >
          Sign in
        </button>
        <button
          onClick={() => {
            setMode("up");
            setError(null);
            setMsg(null);
          }}
          className={`flex-1 rounded-xl py-2 text-sm font-extrabold transition ${
            mode === "up" ? "bg-brand text-on-accent" : "text-muted"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="flex w-full flex-col gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full rounded-2xl border-2 border-line px-4 py-3 outline-none focus:border-brand"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full rounded-2xl border-2 border-line px-4 py-3 outline-none focus:border-brand"
          minLength={6}
          required
        />
        {(error || sessionError) && <p role="alert" className="text-sm font-semibold text-danger">{error ?? sessionError}</p>}
        {msg && <p className="text-sm font-semibold text-brand-dark">{msg}</p>}
        <BigButton type="submit" disabled={busy}>
          {busy ? "…" : mode === "in" ? "Sign in" : "Sign up"}
        </BigButton>
      </form>

      <button
        disabled={busy}
        onClick={async () => {
          setError(null); setBusy(true);
          try { const result = await signInWithGoogle(); if (result.error) setError(result.error); }
          catch { setError("Google sign-in is unavailable. Please try again."); }
          finally { setBusy(false); }
        }}
        className="btn-3d w-full rounded-2xl border-line bg-surface px-6 py-3 font-bold"
      >
        Continue with Google
      </button>
      {mode === "in" && <button className="text-sm underline" disabled={busy} onClick={async () => {
        if (!email.trim()) { setError("Enter your email address first."); return; }
        setBusy(true); setError(null); setMsg(null);
        try {
          const result = await resetPassword(email.trim());
          if (result.error) setError(result.error);
          else setMsg("If this email has an account, a password reset link is on its way.");
        } catch { setError("Password reset is unavailable. Please try again."); }
        finally { setBusy(false); }
      }}>Forgot password?</button>}
      <button className="btn-3d w-full rounded-2xl border-line bg-surface px-6 py-3 font-bold" disabled={busy} onClick={startGuest}>
        {state.placed ? "Continue as guest" : "Try as guest"}
      </button>
    </Splash>
  );
}

function UsernameSetup() {
  const { state, updateUsername, status } = useProgress();
  const [name, setName] = useState("");
  const [gender, setGenderLocal] = useState<Gender>(state.gender);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await updateUsername(name, gender);
    setBusy(false);
    if (res.error) setError(res.error);
  }

  return (
    <Splash subtitle="Pick a username">
      <form onSubmit={submit} className="flex w-full flex-col gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="username"
          className="w-full rounded-2xl border-2 border-line px-4 py-3 text-center text-lg outline-none focus:border-brand"
          maxLength={20}
          autoFocus
        />
        <GenderChoice value={gender} onChange={setGenderLocal} />
        {error && <p className="text-sm font-semibold text-danger">{error}</p>}
        <BigButton type="submit" disabled={busy || status !== "saved" || name.trim().length < 3}>
          Continue
        </BigButton>
        <p className="text-xs text-muted">
          Letters, numbers and underscores. Friends find you by this name.
        </p>
      </form>
    </Splash>
  );
}

/* ============================ shared ============================ */

function Placement({ subtitle, onSkip }: { subtitle: string; onSkip: () => void }) {
  return (
    <Splash subtitle={subtitle}>
      <p className="text-center text-muted">
        Find a starting topic with 8–15 questions. Not sure? Choose “I don&apos;t know” instead of guessing.
      </p>
      <Link
        href="/diagnostic"
        className="btn-3d w-full rounded-2xl border-brand-dark bg-brand px-6 py-3 text-center text-lg font-extrabold text-on-accent"
      >
        Take the placement test
      </Link>
      <button
        onClick={onSkip}
        className="btn-3d w-full rounded-2xl border-line bg-surface px-6 py-3 text-lg font-bold text-muted"
      >
        Skip — I&apos;m a total beginner
      </button>
    </Splash>
  );
}

function BigButton({
  children,
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="btn-3d rounded-2xl border-brand-dark bg-brand px-6 py-3 text-lg font-extrabold text-on-accent"
    >
      {children}
    </button>
  );
}

function Splash({ children, subtitle }: { children?: React.ReactNode; subtitle?: string }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 px-6">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="text-7xl">🇹🇭</span>
        <h1 className="text-4xl font-extrabold tracking-tight">
          Thai <span className="text-brand">Buddy</span>
        </h1>
        {subtitle && <p className="text-lg font-semibold text-muted">{subtitle}</p>}
      </div>
      <div className="flex w-full max-w-xs flex-col items-center gap-3">{children}</div>
    </main>
  );
}
