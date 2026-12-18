import { WORD_BY_ID } from "../data/words";
import type { Level, Word } from "./types";
import { shuffle } from "./exercises";

export type Outcome = "correct" | "incorrect" | "unknown";
export type Question = {
  kind: "reading" | "recall" | "listening" | "situation";
  word: Word;
  options: Word[];
  prompt?: string;
};

function question(kind: Question["kind"], ids: string[], prompt?: string): Question {
  const pool = ids.map(id => WORD_BY_ID[id]);
  const [word, ...others] = prompt ? pool : shuffle(pool);
  return { kind, word, options: shuffle([word, ...shuffle(others).slice(0, 3)]), prompt };
}

// Separate pools keep feedback on one item from giving away a later target.
export function makeTest() {
  return {
    basic: [
      question("reading", ["hello", "thanks", "sorry", "bye"]),
      question("recall", ["n1", "n2", "n3", "n4", "n5"]),
      question("listening", ["red", "blue", "white", "green", "black"]),
      question("situation", ["no_offer", "no_permission", "no_stock", "yes"],
        "A cashier offers a bag. How do you say ‘No, thank you’?"),
    ],
    everyday: [
      question("reading", ["rice", "egg", "noodles", "chicken_food"]),
      question("listening", ["mother", "father", "older_sib", "friend"]),
      question("recall", ["today", "tomorrow", "yesterday", "morning"]),
      question("situation", ["water", "tea", "coffee", "milk"], "You want water at a café. Which drink do you order?"),
    ],
    practical: [
      question("listening", ["count_water1", "count_beer2", "count_rice1", "count_coffee2"]),
      question("situation", ["ph_discount", "ph_howmuch", "ph_toilet", "ph_again"],
        "You know the price. How do you ask for a discount?"),
      question("reading", ["hospital", "market", "school", "restaurant"]),
      question("recall", ["left", "right", "straight", "near", "far"]),
    ],
    final: [
      question("reading", ["happy", "sad", "angry", "tired", "hungry"]),
      question("listening", ["sleep", "walk", "run", "eat", "drink"]),
      question("recall", ["time", "work", "love", "country", "language", "book", "phone"]),
    ],
    basicsCheck: [
      question("reading", ["n10", "n20", "n50", "n100"]),
      question("listening", ["you", "we", "heshe", "i_f"]),
      question("recall", ["n6", "n7", "n8", "n9"]),
      question("situation", ["howareyou", "imfine", "polite_m", "polite_f"],
        "You meet a friend. How do you ask how they are?"),
    ],
    everydayCheck: [
      question("reading", ["apple", "banana", "mango", "orange"]),
      question("listening", ["head", "hand", "foot", "mouth"]),
      question("recall", ["week", "month", "year", "day"]),
    ],
  };
}

type Block = keyof ReturnType<typeof makeTest>;
export type Step = { block: Block; index: number } | { level: Level };

export function count(answers: Outcome[], outcome: Outcome) {
  return answers.filter(a => a === outcome).length;
}

// Require 3/4 at each gate. After a weak block, recheck the preceding
// material with fresh items instead of continuing into harder questions.
export function nextStep(answers: Outcome[]): Step {
  const n = answers.length;
  const score = (start: number, end: number) => count(answers.slice(start, end), "correct");
  if (n < 4) return { block: "basic", index: n };
  if (score(0, 4) < 3) {
    if (n < 8) return { block: "basicsCheck", index: n - 4 };
    return { level: score(0, 8) >= 6 ? 2 : 1 };
  }
  if (n < 8) return { block: "everyday", index: n - 4 };
  if (score(4, 8) < 3) {
    if (n < 11) return { block: "basicsCheck", index: n - 8 };
    return { level: score(8, 11) >= 2 ? 2 : 1 };
  }
  if (n < 12) return { block: "practical", index: n - 8 };
  if (score(8, 12) < 3) {
    if (n < 15) return { block: "everydayCheck", index: n - 12 };
    return { level: score(12, 15) >= 2 ? 3 : 2 };
  }
  if (n < 15) return { block: "final", index: n - 12 };
  return { level: score(12, 15) === 3 ? 5 : 4 };
}
