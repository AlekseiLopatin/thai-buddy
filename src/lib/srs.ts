export const SKILLS = ["reading", "listening", "recall"] as const;
export type Skill = typeof SKILLS[number];
export interface Schedule { box: number; due: number; assessedAt?: number }
type Schedules = Partial<Record<Skill, Schedule>>;
// Retain a word-level summary for the map and legacy snapshots.
export interface SrsCard { box: number; due: number; skills?: Schedules }
export interface ReviewResult { wordId: string; skill: Skill; correct: boolean; unknown?: boolean; assisted?: boolean; solvedWithHint?: boolean; at?: number }

export function grade(results: ReviewResult[]) {
  const hits = results.filter(r => r.correct).length;
  const ratio = results.length ? hits / results.length : 0;
  const passed = ratio >= 0.6 && results.some(r => r.correct && !r.wordId.startsWith("build:"));
  return { passed, strong: passed && ratio >= 0.8, accuracy: Math.floor(100 * hits / (results.length || 1)) };
}

const DAY = 86_400_000;
const intervals = [10 * 60_000, DAY, 3 * DAY, 7 * DAY, 14 * DAY, 30 * DAY, 60 * DAY];

function parseSchedule(value: unknown): Schedule | undefined {
  if (!value || typeof value !== "object") return;
  const { box, due, assessedAt } = value as Schedule;
  if (!Number.isInteger(box) || box < 1 || box > intervals.length ||
      !Number.isFinite(due) || due < 0) return;
  return Number.isFinite(assessedAt) ? { box, due, assessedAt } : { box, due };
}

export function schedules(card?: SrsCard): Schedules {
  if (!card) return {};
  return card.skills ?? { reading: { box: card.box, due: card.due } };
}

function summarize(skills: Schedules): SrsCard {
  const earliest = Object.values(skills).sort((a, b) => a.due - b.due)[0];
  return { box: Math.min(6, earliest.box), due: earliest.due, skills };
}

export function parseCard(raw: unknown): SrsCard | undefined {
  const skills: Schedules = {};
  for (const key of SKILLS) {
    const entry = parseSchedule((raw as SrsCard | null)?.skills?.[key]);
    if (entry) skills[key] = entry;
  }
  return Object.keys(skills).length ? summarize(skills) : parseSchedule(raw);
}

export function dueSkills(card: SrsCard, now: number): Skill[] {
  const skills = schedules(card);
  return SKILLS.filter(key => (skills[key]?.due ?? Infinity) <= now);
}

export function scheduleReviews(cards: Record<string, SrsCard>, results: ReviewResult[], now: number) {
  const next = { ...cards };
  // Only initial submissions enter this list. Two exercises for the same skill
  // can advance it once at most; either independent miss requires relearning.
  const attempts = new Map<string, ReviewResult>();
  for (const result of results) {
    const key = result.wordId + ":" + result.skill;
    const prior = attempts.get(key);
    if (!prior || (prior.correct && !result.correct)) attempts.set(key, result);
  }
  for (const { wordId, skill, correct, solvedWithHint, at = now } of attempts.values()) {
    const skills = schedules(next[wordId]);
    const old = skills[skill];
    if ((correct || solvedWithHint) && old && at < old.due) continue;
    const box = solvedWithHint && old ? old.box :
      correct && old ? Math.min(intervals.length, old.box + 1) : 1;
    next[wordId] = summarize({
      ...skills, [skill]: { box, due: now + intervals[box - 1], assessedAt: at },
    });
  }
  return next;
}

export function mergeCard(a: SrsCard, b: SrsCard, accountConflict: boolean): SrsCard {
  const earlier = (x: Schedule, y: Schedule) => ({
    box: Math.min(x.box, y.box), due: Math.min(x.due, y.due),
  });
  if (!a.skills && !b.skills) return earlier(a, b);
  const merged = { ...schedules(a) };
  const incoming = schedules(b);
  for (const key of SKILLS) {
    const x = merged[key], y = incoming[key];
    if (!y) continue;
    if (!x) { merged[key] = y; continue; }
    const left = x.assessedAt ?? 0, right = y.assessedAt ?? 0;
    if (accountConflict && left !== right) {
      merged[key] = left > right ? x : y;
    } else {
      // A guest import must never postpone an existing review.
      merged[key] = { ...earlier(x, y), assessedAt: Math.max(left, right) };
    }
  }
  return summarize(merged);
}
