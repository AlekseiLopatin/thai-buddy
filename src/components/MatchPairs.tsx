"use client";

import { useState } from "react";
import { shuffle } from "@/lib/exercises";
import { displayThai } from "@/lib/polite";
import { speakThai } from "@/lib/speech";
import type { ReviewResult } from "@/lib/srs";
import type { Gender, Word } from "@/lib/types";
import { useAudioMode } from "./AudioMode";

type Side = "thai" | "english";
type Pick = { side: Side; word: Word };

export default function MatchPairs({ words, gender, onFinish }: {
  words: Word[];
  gender: Gender;
  onFinish: (attempts: ReviewResult[]) => void;
}) {
  const { muted } = useAudioMode();
  const [columns] = useState(() => ({ thai: shuffle(words), english: shuffle(words) }));
  const [pick, setPick] = useState<Pick | null>(null);
  const [wrong, setWrong] = useState<Pick[]>([]);
  const [revealed, setRevealed] = useState<Word | null>(null);
  const [resolved, setResolved] = useState<string[]>([]);
  const [attempts, setAttempts] = useState<ReviewResult[]>([]);
  const done = resolved.length === words.length;

  // The first selected tile is the prompt, not the distractor chosen for it.
  function record(word: Word, correct: boolean, unknown: boolean, at: number) {
    if (attempts.some(r => r.wordId === word.id)) return;
    setAttempts([...attempts, { wordId: word.id, skill: "reading", correct, unknown, at }]);
  }

  function choose(tile: Pick, at: number) {
    if (revealed || resolved.includes(tile.word.id)) return;
    setWrong([]);
    if (tile.side === "thai" && !muted) speakThai(displayThai(tile.word, gender).thai);
    if (!pick || pick.side === tile.side) {
      setPick(pick?.word.id === tile.word.id ? null : tile);
      return;
    }
    const correct = pick.word.id === tile.word.id;
    // A forced final match is checked independently after the grid.
    if (resolved.length < words.length - 1) record(pick.word, correct, false, at);
    if (correct) setResolved([...resolved, pick.word.id]);
    else setWrong([pick, tile]);
    setPick(null);
  }

  function unknown(at: number) {
    const word = pick?.word ?? columns.thai.find(w => !resolved.includes(w.id))!;
    record(word, false, true, at);
    setWrong([]);
    setPick(null);
    setRevealed(word);
  }

  const solution = revealed && displayThai(revealed, gender);
  return (
    <section className="flex flex-1 flex-col gap-4 py-5 text-center">
      <h2 className="text-xl font-bold">Match the pairs</h2>
      <p role="status" className="text-sm text-muted">
        {wrong.length ? "Try another pair" : done ? "All pairs reviewed" : resolved.length + " / " + words.length}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {columns.thai.map((_, row) => (["thai", "english"] as const).map(side => {
          const word = columns[side][row];
          const hidden = resolved.includes(word.id);
          const active = revealed?.id === word.id || (pick?.side === side && pick.word.id === word.id);
          const error = wrong.some(tile => tile.side === side && tile.word.id === word.id);
          const color = active ? "border-brand bg-brand-soft" : error ? "border-danger bg-error-soft" : "border-line bg-surface";
          return (
            <button key={side + word.id} lang={side === "thai" ? "th" : "en"} disabled={hidden || !!revealed}
              aria-hidden={hidden} aria-pressed={active} onClick={() => choose({side, word}, Date.now())}
              className={`min-h-16 rounded-xl border-2 px-2 py-3 font-bold [overflow-wrap:anywhere] motion-safe:transition-all ${color}
                ${hidden ? "pointer-events-none scale-90 opacity-0" : ""} ${side === "thai" ? "font-thai text-xl leading-relaxed" : "text-sm"}`}>
              {side === "thai" ? displayThai(word, gender).thai : word.en}
            </button>
          );
        }))}
      </div>
      <div className="sticky bottom-0 space-y-3 bg-background py-3">
        {revealed && solution && <div role="status">
          <p lang="th" className="font-thai text-xl leading-relaxed">{solution.thai}</p>
          <p>{solution.roman} · {revealed.en}</p>
        </div>}
        {done || revealed ? (
          <button className="btn-3d w-full rounded-xl border-brand-dark bg-brand py-3 font-bold text-on-accent"
            onClick={() => {
              if (!revealed) return onFinish(attempts);
              if (resolved.length + 1 === words.length) return onFinish(attempts);
              setResolved([...resolved, revealed.id]);
              setRevealed(null);
            }}>Continue</button>
        ) : <button className="py-3 font-bold text-muted underline" onClick={() => unknown(Date.now())}>I don&apos;t know</button>}
      </div>
    </section>
  );
}
