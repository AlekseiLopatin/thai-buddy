"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useProgress } from "@/lib/progress";
import { mergeProgress } from "@/lib/progress-state";

const button = "btn-3d rounded-2xl border-line bg-surface px-5 py-3 font-bold disabled:opacity-50";
export default function ProgressBoundary({ children }: { children: React.ReactNode }) {
  const p = useProgress();
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [exitError, setExitError] = useState<string | null>(null);
  if (pathname === "/reset-password") return children;
  const conflict = p.status === "conflict";
  if (!p.hydrated || conflict || p.status === "loading") {
    return <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-bold">{conflict ? "Progress needs your attention" : p.error ? "Account unavailable" : "Loading progress..."}</h1>
      {(p.error || exitError) && <p role="alert" className="text-danger">{exitError ?? p.error}</p>}
      {conflict && <>
        <p>Merge keeps completed lessons and combines newly tracked XP from both devices. Older progress uses the higher total. Account-only replaces this device&apos;s unsaved progress.</p>
        <button className={button} onClick={() => void p.resolveConflict(true)}>Merge with account</button>
        <button className={button} onClick={() => {
          if (confirm("Replace unsaved device progress with the account version?")) void p.resolveConflict(false);
        }}>Use account only</button>
      </>}
      {p.status === "error" && !p.hydrated && <button className={button} onClick={p.retry}>Retry loading</button>}
      {user && (p.error || conflict) && <button className={button} onClick={async () => {
        try { const result = await signOut(); if (result.error) setExitError(result.error); }
        catch { setExitError("Sign out failed. Please try again."); }
      }}>Sign out</button>}
    </main>;
  }
  if (user && p.guestOffer) {
    const guest = p.guestOffer.state;
    const merged = mergeProgress(p.state, guest);
    const busy = p.status !== "saved";
    return <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-bold">Bring your guest progress?</h1>
      <p>Signed in as {p.username ? `@${p.username}` : user.email}. Only import this device&apos;s progress if it is yours.</p>
      <table className="w-full text-left text-sm"><thead><tr><th>Progress</th><th>Account</th><th>Guest</th><th>After merge</th></tr></thead>
        <tbody><tr><th className="py-3">XP</th><td>{p.state.xp}</td><td>{guest.xp}</td><td>{merged.xp}</td></tr>
          <tr><th>Lessons</th><td>{p.state.completedLessons.length}</td><td>{guest.completedLessons.length}</td><td>{merged.completedLessons.length}</td></tr></tbody></table>
      <p className="text-sm text-muted">Lessons are combined. XP uses the higher total, not a sum. Reviews keep the earlier due date. The guest copy stays on this device.</p>
      <button className={button} disabled={busy} onClick={p.importGuest}>Import guest progress</button>
      <button className={button} disabled={busy} onClick={p.skipImport}>Keep account progress</button>
      <SyncStatus />
    </main>;
  }
  return <>{p.storageError && <p role="alert" className="bg-error-soft px-4 py-3 text-sm text-danger">{p.storageError}</p>}
    {user && p.status === "error" && <div className="bg-error-soft px-4 py-3"><SyncStatus /></div>}{children}</>;
}

export function SyncStatus() {
  const { user } = useAuth();
  const p = useProgress();
  if (!user) return <p className="text-xs text-muted">{p.storageError ?? "Guest progress is saved only in this browser."}</p>;
  return <div className="text-sm" role="status" aria-live="polite">
    {p.status === "saved" && <span className="text-muted">Saved to your account</span>}
    {(p.status === "saving" || p.status === "pending") && <span>Saving to your account...</span>}
    {p.status === "error" && <div className="text-danger"><p>{p.error}</p><button className="mt-2 underline" onClick={p.retry}>Retry save</button></div>}
  </div>;
}
