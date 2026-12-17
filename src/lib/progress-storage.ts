import { initialProgress, normalizeProgress, type ProgressState, type XpAward } from "./progress-state";

export const GUEST_KEY = "thai-buddy-guest-v2";
export const LEGACY_KEY = "thai-buddy-v1";
export const accountKey = (id: string) => `thai-buddy-account-v2:${id}`;
export const receiptKey = (id: string, guestId: string) => `thai-buddy-import-v2:${id}:${guestId}`;
export interface GuestRecord { id: string; version: number; state: ProgressState }
export interface AccountRecord { owner: string; state: ProgressState; revision: string | null; dirty: boolean; sessions: string[]; pendingXp: XpAward[]; importToken?: string | null }

export function readJson(storage: Pick<Storage, "getItem">, key: string): unknown {
  const value = storage.getItem(key);
  try { return value ? JSON.parse(value) : null; } catch { return null; }
}
export function readGuest(storage: Pick<Storage, "getItem">): GuestRecord {
  const raw = readJson(storage, GUEST_KEY) as Partial<GuestRecord> | null;
  return raw && typeof raw.id === "string" && Number.isSafeInteger(raw.version) && Number(raw.version) >= 0
    ? { id: raw.id, version: raw.version!, state: normalizeProgress(raw.state) }
    : { id: crypto.randomUUID(), version: 0, state: initialProgress() };
}
export function readAccount(storage: Pick<Storage, "getItem">, id: string): AccountRecord | null {
  const raw = readJson(storage, accountKey(id)) as Partial<AccountRecord> | null;
  if (!raw || raw.owner !== id || !(raw.revision === null || typeof raw.revision === "string")) return null;
  return { owner: id, state: normalizeProgress(raw.state), revision: raw.revision,
    dirty: raw.dirty === true, sessions: Array.isArray(raw.sessions) ? raw.sessions.filter(x => typeof x === "string").slice(-500) : [],
    pendingXp: raw.dirty && Array.isArray(raw.pendingXp) ? raw.pendingXp.filter(a =>
      a && typeof a.id === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(a.id)
      && Number.isSafeInteger(a.xp) && a.xp > 0 && typeof a.day === "string") : [],
    importToken: typeof raw.importToken === "string" ? raw.importToken : null };
}
