import { ALL_LESSONS } from "../data/curriculum";
import type { Gender, Level } from "./types";

import { grade, mergeCard, parseCard, scheduleReviews, type SrsCard, type ReviewResult } from "./srs";
export type { SrsCard, ReviewResult } from "./srs";

export interface ProgressState {
  name: string | null;
  gender: Gender;
  placed: boolean;
  level: Level;
  recommendedLevel?: Level;
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  completedLessons: string[];
  dailyGoal: number;
  todayDate: string | null;
  todayXp: number;
  srs: Record<string, SrsCard>;
}

export function initialProgress(): ProgressState {
  return { name: null, gender: "female", placed: false, level: 1, xp: 0,
    streak: 0, lastActiveDate: null, completedLessons: [], dailyGoal: 30,
    todayDate: null, todayXp: 0, srs: {} };
}

const count = (v: unknown, fallback = 0) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 2_000_000_000 ? v : fallback;
const date = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
const object = (v: unknown): Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};

function advanceLevel(start: Level, completed: string[]): Level {
  let level = start;
  while (level < 5) {
    const lessons = ALL_LESSONS.filter(l => l.level === level);
    if (!lessons.length || !lessons.every(l => completed.includes(l.id))) break;
    level = (level + 1) as Level;
  }
  return level;
}

/** Treat browser storage and remote snapshots as untrusted input. */
export function normalizeProgress(value: unknown): ProgressState {
  const v = object(value);
  const level = count(v.level, 1);
  const recommendation = count(v.recommendedLevel);
  const srs: Record<string, SrsCard> = Object.create(null);
  for (const [id, raw] of Object.entries(object(v.srs))) {
    const card = parseCard(raw);
    if (card) srs[id] = card;
  }
  const completedLessons = Array.isArray(v.completedLessons)
    ? [...new Set(v.completedLessons.filter((x): x is string => typeof x === "string" && x.length < 100))] : [];
  return { name: typeof v.name === "string" ? v.name.trim().slice(0, 80) || null : null,
    gender: v.gender === "male" ? "male" : "female", placed: v.placed === true,
    recommendedLevel: recommendation >= 1 && recommendation <= 5 ? recommendation as Level : undefined,
    level: advanceLevel((level >= 1 && level <= 5 ? level : 1) as Level, completedLessons),
    xp: count(v.xp), streak: count(v.streak), lastActiveDate: date(v.lastActiveDate),
    completedLessons,
    dailyGoal: Math.max(1, count(v.dailyGoal, 30)), todayDate: date(v.todayDate), todayXp: count(v.todayXp), srs };
}

export function localDay(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function refreshDay(s: ProgressState, now = new Date()): ProgressState {
  const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
  return { ...s, todayXp: s.todayDate === localDay(now) ? s.todayXp : 0,
    streak: s.lastActiveDate === localDay(now) || s.lastActiveDate === localDay(yesterday) ? s.streak : 0 };
}

export function reviewProgress(s: ProgressState, results: ReviewResult[], now = Date.now()): ProgressState {
  return { ...s, srs: scheduleReviews(s.srs, results, now) };
}

export function finishLesson(s: ProgressState, lessonId: string, xp: number, results: ReviewResult[], now = new Date()): ProgressState {
  if (results.length && xp === 0) return reviewProgress(s, results, now.getTime());
  const day = localDay(now);
  const fresh = refreshDay(s, now);
  const passed = !results.length || grade(results).passed;
  const completedLessons = !passed || lessonId.startsWith("__") ? s.completedLessons : [...new Set([...s.completedLessons, lessonId])];
  return reviewProgress({ ...fresh, xp: s.xp + xp, todayXp: fresh.todayXp + xp,
    todayDate: day, lastActiveDate: day, streak: s.lastActiveDate === day ? Math.max(1, s.streak) : fresh.streak + 1,
    completedLessons }, results, now.getTime());
}

/** Idempotent import: never add XP twice or postpone an already-due review. */
export function mergeProgress(account: ProgressState, incoming: ProgressState, accountConflict = false): ProgressState {
  const srs = { ...account.srs };
  for (const [id, card] of Object.entries(incoming.srs)) {
    srs[id] = srs[id] ? mergeCard(srs[id], card, accountConflict) : { ...card };
  }
  const recent = (account.lastActiveDate ?? "") >= (incoming.lastActiveDate ?? "") ? account : incoming;
  const sameDay = account.todayDate === incoming.todayDate;
  const daily = (account.todayDate ?? "") >= (incoming.todayDate ?? "") ? account : incoming;
  const completedLessons = [...new Set([...account.completedLessons, ...incoming.completedLessons])].sort();
  return { ...account, name: account.name ?? incoming.name,
    gender: account.placed ? account.gender : incoming.gender,
    recommendedLevel: accountConflict ? incoming.recommendedLevel ?? account.recommendedLevel :
      account.recommendedLevel ?? incoming.recommendedLevel,
    placed: account.placed || incoming.placed, level: advanceLevel(Math.max(account.level, incoming.level) as Level, completedLessons),
    xp: Math.max(account.xp, incoming.xp),
    streak: account.lastActiveDate === incoming.lastActiveDate ? Math.max(account.streak, incoming.streak) : recent.streak,
    lastActiveDate: recent.lastActiveDate, todayDate: daily.todayDate,
    todayXp: sameDay ? Math.max(account.todayXp, incoming.todayXp) : daily.todayXp,
    completedLessons, srs };
}

export interface XpAward { id: string; xp: number; day: string }

/** The same session can be replayed after a lost response or a second conflict. */
export function mergeAccountProgress(remote: ProgressState, local: ProgressState,
  credited: readonly string[] | undefined, pending: readonly XpAward[]) {
  const merged = mergeProgress(remote, local, true);
  if (!credited || !pending.length) return merged;
  const seen = new Set(credited);
  let total = remote.xp;
  let daily = remote.todayDate === merged.todayDate ? remote.todayXp : 0;
  for (const award of pending) {
    if (seen.has(award.id)) continue;
    seen.add(award.id);
    total += award.xp;
    if (award.day === merged.todayDate) daily += award.xp;
  }
  return { ...merged, xp: Math.max(merged.xp, total), todayXp: Math.max(merged.todayXp, daily) };
}

export function creditedSessions(credited: string[] | undefined, pending: XpAward[]) {
  if (!credited || !pending.length) return credited;
  return [...new Set([...credited, ...pending.map(a => a.id)])];
}

export function hasProgress(s: ProgressState): boolean {
  return s.placed || s.xp > 0 || s.completedLessons.length > 0 || Object.keys(s.srs).length > 0;
}

export function dueWordIds(srs: Record<string, SrsCard>, now = Date.now()): string[] {
  return Object.entries(srs).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
}
