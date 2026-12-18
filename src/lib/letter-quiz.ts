import { CONSONANTS, TONES, type Letter, type Tone } from "../data/alphabet";
import { shuffle } from "./exercises";

export interface QuizQuestion {
  title: string;
  prompt?: string;
  example: Tone | Letter;
  options: string[];
  answer: string;
  fallback?: QuizQuestion;
}

function forward(letter: Letter, others: Letter[]): QuizQuestion {
  return {
    title: "Which sound does this letter make?",
    prompt: letter.char,
    example: letter,
    options: shuffle([letter, ...others]).map(l => l.sound),
    answer: letter.sound,
  };
}

export function letterQuestions(letters: Letter[]): QuizQuestion[] {
  const consonants = letters === CONSONANTS;
  // Only clear word-initial examples with a unique sound in this alphabet.
  // Exclude clusters, silent carriers and consonants inside compound words.
  const eligible = letters.filter(l => !consonants ||
    ("กงจบมรว".includes(l.char) && letters.filter(x => x.sound === l.sound).length === 1));
  const audio = shuffle(eligible).slice(0, 4);
  const visual = shuffle(letters.filter(l => !audio.includes(l))).slice(0, 4);
  return shuffle([...audio, ...visual]).map(letter => {
    const distinct = new Map(shuffle(letters.filter(l => l.sound !== letter.sound))
      .map(l => [l.sound, l]));
    const others = [...distinct.values()].slice(0, 3);
    const fallback = forward(letter, others);
    if (!audio.includes(letter)) return fallback;
    return {
      title: consonants ? "Which consonant starts the word?" : "Which vowel do you hear?",
      example: letter,
      options: shuffle([letter, ...others]).map(l => l.char),
      answer: letter.char,
      fallback,
    };
  });
}

const BPAA: Record<string, [string, string, string]> = {
  "t-mid": ["ปา", "bpaa", "to throw"],
  "t-low": ["ป่า", "bpàa", "forest"],
  "t-falling": ["ป้า", "bpâa", "aunt (older than a parent)"],
  "t-high": ["ป๊า", "bpáa", "dad (informal)"],
  "t-rising": ["ป๋า", "bpǎa", "dad (familiar)"],
};

export const PRACTICE_TONES = [...TONES, ...TONES.map(tone => {
    const [exampleThai, exampleRoman, exampleEn] = BPAA[tone.id];
    return { ...tone, exampleThai, exampleRoman, exampleEn };
  })];

export function toneQuestions(): QuizQuestion[] {
  return shuffle(PRACTICE_TONES).map(tone => ({
    title: "Which tone is this?",
    example: tone,
    options: TONES.map(t => t.name),
    answer: tone.name,
  }));
}
