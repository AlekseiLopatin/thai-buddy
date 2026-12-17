import { WORDS } from "@/data/words";
import { Word } from "./types";

import { dueSkills, schedules, type SrsCard, type Skill, type ReviewResult, SKILLS } from "./srs";

type Kind = "pickImage" | "pickEnglish" | "pickThai" | "listen";
export interface Exercise {
  kind: Kind;
  word: Word;
  options: Word[];
  retry?: boolean;
}

export function skillOf(kind: Kind): Skill {
  return kind === "listen" ? "listening" : kind === "pickThai" ? "recall" : "reading";
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick `n` distractor words, strongly preferring the same category, then any. */
function distractors(word: Word, n: number): Word[] {
  const sameCat = shuffle(WORDS.filter((w) => w.id !== word.id && w.category === word.category));
  const others = shuffle(WORDS.filter((w) => w.id !== word.id && w.category !== word.category));
  return [...sameCat, ...others].slice(0, n);
}

function options(word: Word): Word[] {
  return shuffle([word, ...distractors(word, 3)]);
}

function exercise(word: Word, kind: Kind): Exercise {
  return { kind, word, options: options(word) };
}

export function buildExercises(words: Word[], cards: Record<string, SrsCard> = {}): Exercise[] {
  const order = shuffle(words);
  const first = order.map(word => exercise(word, word.isPhrase ? "pickEnglish" : "pickImage"));
  const second = order.map((word, i) => {
    const { listening, recall } = schedules(cards[word.id]);
    const listen = listening?.due === recall?.due ? i % 2 === 0
      : (listening?.due ?? 0) < (recall?.due ?? 0);
    return exercise(word, listen ? "listen" : "pickThai");
  });
  // Keep the same distance between the two encounters for every word.
  return [...first, ...second];
}

export function reviewExercises(words: Word[], cards: Record<string, SrsCard>, now: number): Exercise[] {
  const kinds: Record<Skill, Kind> = { reading: "pickEnglish", listening: "listen", recall: "pickThai" };
  return SKILLS.flatMap(skill => words.filter(word => dueSkills(cards[word.id], now).includes(skill))
    .map(word => exercise(word, kinds[skill])));
}

export function replaceListening(queue: Exercise[], pos: number): Exercise[] {
  return queue.map((ex, i) => i === pos && ex.kind === "listen"
    ? { ...ex, kind: "pickEnglish", options: shuffle(ex.options) } : ex);
}

export function retryLater(queue: Exercise[], pos: number): Exercise[] {
  const ex = queue[pos];
  const next = [...queue];
  const retry = { ...ex, retry: true, options: shuffle(ex.options) };
  // If another prompt for this word is nearby, leave room beyond it.
  const index = [4, 3, 5].map(gap => pos + gap + 1)
    .find(i => i <= next.length && next[i - 1].word.id !== ex.word.id && next[i]?.word.id !== ex.word.id)
    ?? Math.min(pos + 4, next.length);
  next.splice(index, 0, retry);
  return next;
}

export function lessonStats(results: ReviewResult[]) {
  const missed = new Set(results.filter(r => !r.correct).map(r => r.wordId));
  const words = new Set(results.map(r => r.wordId));
  const correct = results.filter(r => r.correct).length;
  return {
    xp: 10 + 2 * (words.size - missed.size),
    accuracy: results.length ? Math.round(100 * correct / results.length) : 0,
    review: missed.size,
    breakdown: SKILLS.map(skill => {
      const attempts = results.filter(r => r.skill === skill);
      return { skill, total: attempts.length, correct: attempts.filter(r => r.correct).length };
    }),
  };
}

export { speakThai } from "./speech";
