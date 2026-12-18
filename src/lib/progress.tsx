"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import { loadProfile, rowToState, saveProgress, setUsername as dbSetUsername, ProgressConflict } from "./db";
import { creditedSessions, mergeAccountProgress, type XpAward, finishLesson, hasProgress, initialProgress, mergeProgress, normalizeProgress, refreshDay, type ProgressState, type ReviewResult } from "./progress-state";
import { accountKey, GUEST_KEY, LEGACY_KEY, readAccount, readGuest, readJson, receiptKey, type GuestRecord } from "./progress-storage";
import type { Gender, Level } from "./types";
export { dueWordIds } from "./progress-state";
export type { ProgressState, ReviewResult, SrsCard } from "./progress-state";

type Status = "loading" | "local" | "saved" | "pending" | "saving" | "error" | "conflict";
interface Model {
  owner: string | null; state: ProgressState; loaded: boolean; username: string | null;
  revision: string | null; dirty: boolean; seq: number; sessions: string[];
  credited?: string[]; pendingXp: XpAward[];
  status: Status; error: string | null; offer: GuestRecord | null; importToken: string | null;
}
const empty = (): Model => ({ owner: null, state: initialProgress(), loaded: false, username: null,
  revision: null, dirty: false, seq: 0, sessions: [], pendingXp: [], status: "loading", error: null, offer: null, importToken: null });
const message = (e: unknown) => e instanceof Error ? e.message : "Connection failed. Please try again.";

interface ProgressContextValue {
  state: ProgressState; hydrated: boolean; synced: boolean; username: string | null;
  status: Status; error: string | null; storageError: string | null; guestMode: boolean;
  guestOffer: GuestRecord | null; legacyAvailable: boolean;
  startGuest: () => void; openSignIn: () => void; restoreLegacy: () => void;
  setName: (name: string) => void; setGender: (gender: Gender) => void; setPlacement: (level: Level) => void;
  completeLesson: (id: string, xp: number, sessionId: string, results?: ReviewResult[]) => void;
  updateUsername: (name: string, gender?: Gender) => Promise<{ error: string | null }>;
  retry: () => void; resolveConflict: (merge: boolean) => Promise<void>;
  importGuest: () => void; skipImport: () => void; reset: () => void;
}
const Context = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const { configured, user, loading } = useAuth();
  const userId = user?.id ?? null;
  const [model, setModel] = useState<Model>(empty);
  const current = useRef(model);
  const guest = useRef<GuestRecord | null>(null);
  const epoch = useRef(0);
  const inFlight = useRef(false);
  const [reload, setReload] = useState(0);
  const [guestMode, setGuestMode] = useState(!configured);
  const [legacyAvailable, setLegacyAvailable] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const publish = useCallback((m: Model) => { current.current = m; setModel(m); }, []);
  const store = useCallback((key: string, value: unknown) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { setStorageError("Browser storage is unavailable. Keep this tab open until your progress is saved to an account."); return false; }
  }, []);
  const persistAccount = useCallback((m: Model) => {
    if (m.owner) store(accountKey(m.owner), { owner: m.owner, state: m.state, revision: m.revision,
      dirty: m.dirty, sessions: m.sessions, pendingXp: m.pendingXp, importToken: m.importToken });
  }, [store]);

  useEffect(() => {
    if (loading) return;
    const generation = ++epoch.current;
    inFlight.current = false;
    let cached: ReturnType<typeof readAccount> = null;
    let offer: GuestRecord | null = null;
    try {
      guest.current = readGuest(localStorage);
      setLegacyAvailable(!!readJson(localStorage, LEGACY_KEY));
      setGuestMode(!configured || sessionStorage.getItem("thai-buddy-mode") === "guest");
      if (userId) {
        cached = readAccount(localStorage, userId);
        const g = guest.current;
        if (hasProgress(g.state) && readJson(localStorage, receiptKey(userId, g.id)) !== g.version) offer = g;
      }
    } catch {
      setStorageError("Browser storage is unavailable. Progress may be lost when this tab closes.");
      guest.current ??= { id: crypto.randomUUID(), version: 0, state: initialProgress() };
    }
    if (!userId) {
      publish({ ...empty(), state: refreshDay(guest.current!.state), loaded: true, status: "local" });
      return () => { epoch.current = generation + 1; };
    }
    publish({ ...empty(), owner: userId });
    (async () => {
      try {
        const row = await loadProfile(userId);
        if (generation !== epoch.current) return;
        if (!row) throw new Error("Your account profile is missing. No local data has been uploaded. Please contact support.");
        const remote = normalizeProgress(rowToState(row));
        const conflict = cached?.dirty && cached.revision !== row.updated_at;
        const next: Model = { ...empty(), owner: userId, loaded: true, username: row.username,
          revision: row.updated_at, state: refreshDay(cached?.dirty ? cached.state : remote),
          dirty: cached?.dirty ?? false, sessions: cached?.sessions ?? [], offer,
          credited: row.xp_sessions, pendingXp: cached?.pendingXp ?? [],
          importToken: cached?.importToken ?? null,
          status: conflict ? "conflict" : cached?.dirty ? "pending" : "saved",
          error: conflict ? "Unsaved device progress differs from your account. Choose how to continue." : null };
        publish(next);
        // Preserve the old base revision until the user resolves a conflict.
        if (!conflict) persistAccount(next);
      } catch (e) {
        if (generation === epoch.current) publish({ ...empty(), owner: userId, status: "error", error: message(e) });
      }
    })();
    return () => { epoch.current = generation + 1; };
  }, [userId, loading, configured, reload, publish, persistAccount]);

  useEffect(() => {
    if (!model.owner || model.owner !== userId || !model.loaded || !model.dirty || model.status !== "pending" || inFlight.current) return;
    const generation = epoch.current;
    const sent = model;
    inFlight.current = true;
    publish({ ...model, status: "saving" });
    (async () => {
      try {
        const credited = creditedSessions(sent.credited, sent.pendingXp);
        const revision = await saveProgress(sent.owner!, sent.state, sent.revision, credited);
        if (generation !== epoch.current) return;
        const latest = current.current;
        const clean = latest.seq === sent.seq;
        let offer = latest.offer;
        if (sent.importToken && offer && sent.importToken === `${offer.id}:${offer.version}`) {
          store(receiptKey(sent.owner!, offer.id), offer.version);
          offer = null;
        }
        // A lesson completed while this request was in flight belongs to the next save.
        const next = { ...latest, revision, credited, pendingXp: latest.pendingXp.slice(sent.pendingXp.length),
          dirty: !clean, status: clean ? "saved" as const : "pending" as const,
          error: null, offer, importToken: sent.importToken === latest.importToken ? null : latest.importToken };
        inFlight.current = false;
        persistAccount(next); publish(next);
      } catch (e) {
        if (generation !== epoch.current) return;
        inFlight.current = false;
        publish({ ...current.current, status: e instanceof ProgressConflict ? "conflict" : "error", error: message(e) });
      }
    })();
  }, [model, userId, publish, persistAccount, store]);

  useEffect(() => {
    if (!model.dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [model.dirty]);

  const change = useCallback((fn: (s: ProgressState) => ProgressState, sessionId?: string) => {
    const m = current.current;
    if (!m.loaded || m.owner !== userId || m.status === "conflict" || (sessionId && (m.sessions.includes(sessionId) || m.credited?.includes(sessionId)))) return;
    const state = normalizeProgress(fn(m.state));
    const next: Model = { ...m, state, seq: m.seq + 1, dirty: !!m.owner,
      pendingXp: sessionId && m.credited && state.todayDate && state.xp > m.state.xp
        ? [...m.pendingXp, { id: sessionId, xp: state.xp - m.state.xp, day: state.todayDate }] : m.pendingXp,
      sessions: sessionId ? [...m.sessions, sessionId].slice(-500) : m.sessions,
      status: m.owner ? inFlight.current ? "saving" : "pending" : "local", error: null };
    if (m.owner) persistAccount(next);
    else {
      const g = guest.current ?? { id: crypto.randomUUID(), version: 0, state };
      guest.current = { ...g, version: g.version + 1, state };
      store(GUEST_KEY, guest.current);
    }
    publish(next);
  }, [userId, persistAccount, publish, store]);

  const chooseMode = (mode: "guest" | "account") => {
    setGuestMode(mode === "guest");
    try { sessionStorage.setItem("thai-buddy-mode", mode); } catch { /* session remains usable in memory */ }
  };
  const ready = !loading && model.owner === userId && model.loaded && model.status !== "loading";
  const value: ProgressContextValue = {
    state: model.state, hydrated: ready, synced: ready, username: model.username,
    status: model.status, error: model.error, storageError, guestMode, guestOffer: model.offer, legacyAvailable,
    startGuest: () => chooseMode("guest"), openSignIn: () => chooseMode("account"),
    restoreLegacy: () => {
      try { const legacy = readJson(localStorage, LEGACY_KEY); if (legacy && !userId) change(() => normalizeProgress(legacy)); }
      catch { setStorageError("Earlier browser data could not be read."); }
    },
    setName: name => change(s => ({ ...s, name: name.trim().slice(0, 80) || s.name })),
    setGender: gender => change(s => ({ ...s, gender })),
    setPlacement: level => change(s => ({ ...s, placed: true, recommendedLevel: level })),
    completeLesson: (id, xp, sessionId, results = []) => change(s => finishLesson(s, id, xp, results), sessionId),
    updateUsername: async (name, gender) => {
      if (!userId || !ready || model.dirty) return { error: "Wait for your progress to finish saving first." };
      try {
        const result = await dbSetUsername(userId, name, gender);
        if (!result.error) setReload(n => n + 1);
        return result;
      } catch (e) { return { error: message(e) }; }
    },
    retry: () => {
      if (!current.current.loaded) setReload(n => n + 1);
      else publish({ ...current.current, status: "pending", error: null });
    },
    resolveConflict: async merge => {
      if (!userId || inFlight.current) return;
      const generation = epoch.current;
      const original = current.current;
      publish({ ...original, status: "loading" });
      try {
        const row = await loadProfile(userId);
        if (!row) throw new Error("Account profile is missing.");
        if (generation !== epoch.current) return;
        const remote = normalizeProgress(rowToState(row));
        const next: Model = { ...original, username: row.username,
          state: refreshDay(merge ? mergeAccountProgress(remote, original.state, row.xp_sessions, original.pendingXp) : remote),
          credited: row.xp_sessions, pendingXp: merge ? original.pendingXp : [],
          revision: row.updated_at, dirty: merge, seq: original.seq + 1, status: merge ? "pending" : "saved", error: null,
          importToken: merge ? original.importToken : null };
        persistAccount(next); publish(next);
      } catch (e) { if (generation === epoch.current) publish({ ...original, status: "conflict", error: message(e) }); }
    },
    importGuest: () => {
      const m = current.current;
      if (!m.owner || !m.offer || m.status !== "saved") return;
      const next: Model = { ...m, state: mergeProgress(m.state, m.offer.state), dirty: true, seq: m.seq + 1,
        status: "pending", importToken: `${m.offer.id}:${m.offer.version}` };
      persistAccount(next); publish(next);
    },
    skipImport: () => {
      const m = current.current;
      if (!m.owner || !m.offer || m.status !== "saved") return;
      store(receiptKey(m.owner, m.offer.id), m.offer.version);
      publish({ ...m, offer: null });
    },
    reset: () => { if (!userId) change(initialProgress); },
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useProgress() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useProgress must be used within ProgressProvider");
  return ctx;
}
