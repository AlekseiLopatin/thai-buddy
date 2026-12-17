"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  return <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-4 px-6">
    <h1 className="text-2xl font-bold">Reset password</h1>
    {loading ? <p>Loading...</p> : done ? <><p>Password updated.</p><Link href="/" className="underline">Continue</Link></> : !user ? <><p>Open the reset link from your email in this browser.</p><Link href="/" className="underline">Back to sign in</Link></> :
      <form className="flex flex-col gap-4" onSubmit={async e => {
        e.preventDefault(); setError(null);
        if (password !== confirmation) { setError("Passwords do not match."); return; }
        setBusy(true);
        try { const result = await updatePassword(password); if (result.error) setError(result.error); else setDone(true); }
        catch { setError("Password could not be updated. Please try again."); }
        finally { setBusy(false); }
      }}>
        <label>New password<input className="mt-1 w-full rounded-xl border-2 border-line p-3" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <label>Confirm password<input className="mt-1 w-full rounded-xl border-2 border-line p-3" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button disabled={busy} className="btn-3d rounded-2xl border-brand-dark bg-brand p-3 font-bold text-on-accent">{busy ? "Saving..." : "Update password"}</button>
      </form>}
  </main>;
}
