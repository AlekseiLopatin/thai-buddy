import { WORDS, WORD_BY_ID } from "@/data/words";
import { SENTENCES, type Sentence } from "@/data/sentences";
import { Word } from "./types";
import { SHORT_TWENTIES } from "@/data/market";

import { grade, dueSkills, schedules, type SrsCard, type Skill, type ReviewResult, SKILLS } from "./srs";

type Kind = "pickImage" | "pickEnglish" | "pickThai" | "listen" | "listenEnglish" | "pairs" | "sentence";
export interface Exercise {
  kind: Kind;
  word: Word;
  options: Word[];
  retry?: boolean;
  practiceOnly?: boolean;
  sentence?: Sentence;
  priceAudio?: string;
}

export function skillOf(kind: Kind): Skill {
  if (kind === "listen" || kind === "listenEnglish") return "listening";
  return kind === "pickThai" || kind === "sentence" ? "recall" : "reading";
}

export function shuffle<T>(arr: T[]): T[] {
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
  const others = shuffle(WORDS.filter(w => w.category !== word.category && w.category !== "Numbers" && w.category !== "Prices"));
  return [...sameCat, ...others].slice(0, n);
}

function options(word: Word): Word[] {
  return shuffle([word, ...distractors(word, 3)]);
}

function exercise(word: Word, kind: Kind): Exercise {
  return { kind, word, options: options(word) };
}

const PRICE_CONTRASTS: Record<string, string[]> = {
  n11: ["n10","n12","n21"],
  n15: ["n5","n50","n25"],
  n19: ["n9","n90","n29"],
  n21: ["n11","n20","n31"],
  n31: ["n30","n21","n35"],
  n90: ["n9","n19","n99"],
  n150: ["n15","n50","n100"],
};

function priceExercise(word: Word): Exercise {
  const short = SHORT_TWENTIES[word.id];
  const alternatives = PRICE_CONTRASTS[word.id]?.map(id => WORD_BY_ID[id]) ??
    shuffle(WORDS.filter(w => w.category === "Prices" && w.id !== word.id && w.id !== "n0")).slice(0,3);
  return {kind:"listenEnglish", word, options:shuffle([word,...alternatives]),
    priceAudio:(short?.speech ?? word.thai) + "บาท"};
}

export function buildExercises(words: Word[], cards: Record<string, SrsCard> = {}): Exercise[] {
  const order = shuffle(words);
  const first = order.map(word => exercise(word, word.isPhrase || word.category === "Numbers" || word.category === "Prices" ? "pickEnglish" : "pickImage"));
  let audioIndex = 0;
  const second = order.map((word, i) => {
    const { listening, recall } = schedules(cards[word.id]);
    const listen = listening?.due === recall?.due ? i % 2 === 0
      : (listening?.due ?? 0) < (recall?.due ?? 0);
    if (!listen) return exercise(word, "pickThai");
    return exercise(word, audioIndex++ % 2 === 0 ? "listenEnglish" : "listen");
  });
  // Keep the same distance between the two encounters for every word.
  return [...first, ...second];
}

export function reviewExercises(words: Word[], cards: Record<string, SrsCard>, now: number): Exercise[] {
  const kinds: Record<Skill, Kind> = { reading: "pickEnglish", listening: "listenEnglish", recall: "pickThai" };
  return SKILLS.flatMap(skill => words.filter(word => dueSkills(cards[word.id], now).includes(skill))
    .map((word, i) => exercise(word, skill === "listening" && i % 2 ? "listen" : kinds[skill])));
}

// Group four reading checks without crediting the same encounter twice.
// In review, use only scheduled skills; never add a not-yet-due word.
export function sessionExercises(words: Word[], cards: Record<string, SrsCard>, reviewAt?: number) {
  const review = reviewAt !== undefined;
  const queue = review ? reviewExercises(words, cards, reviewAt) : buildExercises(words, cards);
  const readings = queue.filter(ex => skillOf(ex.kind) === "reading");
  if (readings.length >= 4) {
    const start = readings.length > 4 ? 1 : 0;
    const group = readings.slice(start, start + 4).map(ex => ex.word);
    queue.splice(start, 4, { kind: "pairs", word: group[0], options: group });
  }
  const candidates = SENTENCES.filter(s => queue.some(ex => ex.word.id === s.target &&
    (!review || ex.kind === "pickThai")));
  const sentence = shuffle(candidates)[0];
  if (sentence) {
    const word = WORD_BY_ID[sentence.target];
    const options = shuffle([word, ...sentence.alternatives.map(id => WORD_BY_ID[id])]);
    const item: Exercise = { kind: "sentence", sentence, word, options };
    const index = queue.findIndex(ex => ex.kind === "pickThai" && ex.word.id === word.id);
    if (index >= 0) queue[index] = item;
    else queue.push(item);
  }
  // The first encounter with 21 always includes the contracted spoken form.
  // Review still tests only the skills that are actually due.
  if (!review && words.some(w => w.id === "n21") &&
      !queue.some(e => e.word.id === "n21" && skillOf(e.kind) === "listening")) {
    queue.push(priceExercise(WORD_BY_ID.n21));
  }
  for (const [i, ex] of queue.entries()) {
    if (!ex.priceAudio && ex.word.category === "Prices" && ex.word.id !== "n0" && skillOf(ex.kind) === "listening") {
      queue[i] = priceExercise(ex.word);
    }
  }
  return queue;
}

export function pairRetries(results: ReviewResult[], group: Word[] = []): Exercise[] {
  const independent = group.filter(w => !results.some(r => r.wordId === w.id))
    .map(w => exercise(w, "pickEnglish"));
  return [...independent, ...results.filter(r => !r.correct).map(r => ({
    ...exercise(WORD_BY_ID[r.wordId], "pickEnglish"), retry: true,
  }))];
}

// Reading can substitute for a due audio prompt once, never for an
// existing reading schedule (which already has its own due date).
export function reviewSelection(ids: string[], cards: Record<string, SrsCard>, now: number, silent: boolean) {
  const available: string[] = [];
  let deferred = 0;
  for (const id of ids) {
    const skills = dueSkills(cards[id], now);
    const audio = skills.includes("listening");
    if (silent && audio) deferred++;
    if (silent && audio && skills.length === 1 && schedules(cards[id]).reading) continue;
    available.push(id);
  }
  return { available, deferred };
}

export function replaceListening(queue: Exercise[], pos: number, reviewCards?: Record<string, SrsCard>): Exercise[] {
  return queue.map((ex, i) => i === pos && skillOf(ex.kind) === "listening"
    ? { ...ex, kind: "pickEnglish", options: shuffle(ex.options),
      practiceOnly: !!reviewCards && !!schedules(reviewCards[ex.word.id]).reading } : ex);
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
  const vocabulary = results.filter(r => !r.wordId.startsWith("build:"));
  const builds = results.filter(r => r.wordId.startsWith("build:"));
  const missed = new Set(vocabulary.filter(r => !r.correct).map(r => r.wordId));
  const score = grade(results);
  const earned = new Set(vocabulary.filter(r => r.correct).map(r => r.wordId));
  return {
    ...score,
    xp: (score.passed ? 10 : 0) + 2 * (earned.size || Number(builds.some(r => r.correct))),
    builds: { total: builds.length, independent: builds.filter(r => r.correct).length,
      assisted: builds.filter(r => r.assisted && !r.unknown).length },
    unknown: results.filter(r => r.unknown).length,
    review: missed.size,
    breakdown: SKILLS.map(skill => {
      const attempts = vocabulary.filter(r => r.skill === skill);
      return { skill, total: attempts.length, correct: attempts.filter(r => r.correct).length };
    }),
  };
}

export { speakThai } from "./speech";
