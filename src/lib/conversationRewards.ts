import type { Line, Result } from "./conversation";
import type { Mode, Question } from "./marketScenario";
import type { ReviewResult } from "./srs";

const limits: Record<Mode, number> = { Guided: 10, Challenge: 20, Bargaining: 20 };
const weights: Record<Result, number> = { Correct: 4, "With help": 3, "After retry": 2, Shown: 0 };

export function conversationXp(mode: Mode, results: Result[]) {
  const points = results.reduce((sum, result) => sum + weights[result], 0);
  return results.length ? Math.round(limits[mode] * points / (4 * results.length)) : 0;
}

export function assessed(q: Question) {
  return !!q.build || q.answers.some(a => a.wrong);
}

export function conversationReview(q: Question, reply: Line, result: Result, reading: boolean,
  at = Date.now(), firstAttempt?: string[]): ReviewResult[] {
  const correct = result === "Correct";
  const freeChoice = !assessed(q);
  if (freeChoice && correct) return [];
  const short = q.build?.short?.thai === reply.thai;
  const review = (wordId: string): ReviewResult => ({
    wordId, skill: q.price ? (reading ? "reading" : "listening") :
      freeChoice || q.target === "stall_cash" ? "reading" : "recall",
    correct, at, unknown: result === "Shown",
    assisted: result !== "Correct", solvedWithHint: result === "With help",
  });
  const build = q.build;
  if (build?.parts) {
    if (correct) return [review(q.target), ...build.parts.map(part => review(part.id))];
    // Only a substitution within the same slot is unambiguous. A swapped
    // pair or a missing particle is a construction error, not a word error.
    if (result === "After retry" && firstAttempt?.length === build.order.length) {
      const misses = build.order.flatMap((tile,i) => tile === firstAttempt[i] ? [] : [i]);
      if (misses.length && misses.every(i => build.parts?.[i]?.distractor === firstAttempt[i])) {
        return misses.map(i => review(build.parts![i].id));
      }
    }
  }
  return [review(short && correct ? "howmuch" : q.target)];
}
