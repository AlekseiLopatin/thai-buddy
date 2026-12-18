"use client";

import { useState } from "react";
import { accepts, blocksFor, type Builder } from "@/data/builders";
import { shuffle } from "@/lib/exercises";
import { speakThai, stopSpeech } from "@/lib/speech";
import type { ReviewResult } from "@/lib/srs";
import type { Gender } from "@/lib/types";
import { useAudioMode } from "./AudioMode";

const primary = "btn-3d rounded-xl border-brand-dark bg-brand px-6 py-3 font-bold text-on-accent";

export default function BuildSentence({ task, gender, onFinish }: {
  task: Builder;
  gender: Gender;
  onFinish: (result: ReviewResult) => void;
}) {
  const { muted } = useAudioMode();
  const solution = blocksFor(task, gender);
  const [pool] = useState(() => {
    const tiles = shuffle([...solution, ...(task.extras ?? [])]);
    // Avoid offering an already solved sequence.
    if (accepts(task, tiles.slice(0, solution.length), gender)) tiles.unshift(tiles.splice(solution.length - 1, 1)[0]);
    return tiles;
  });
  // Positions, not spellings, distinguish repeated words.
  const [chosen, setChosen] = useState<number[]>([]);
  const [hint, setHint] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const answer = chosen.map(i => pool[i]);
  const valid = accepts(task, answer, gender);
  const full = chosen.length === solution.length;
  const shown = valid ? answer : solution;

  function play(text: string) {
    if (!muted) speakThai(text, () => setFailed(true));
  }

  function check(unknown: boolean, at: number) {
    stopSpeech();
    setResult({ wordId: task.id, skill: "recall", correct: !unknown && valid && !hint,
      unknown, assisted: hint, solvedWithHint: !unknown && valid && hint, at });
  }

  function tile(i: number, selected: boolean) {
    const block = pool[i];
    return (
      <button key={i} disabled={!selected && full}
        onClick={() => {
          setChosen(selected ? chosen.filter(index => index !== i) : [...chosen, i]);
          if (!selected) play(block.thai);
        }}
        className={`flex min-h-12 max-w-full flex-col items-center justify-center rounded-xl border-2 px-3 py-2 [overflow-wrap:anywhere] ${selected ? "border-brand bg-brand-soft" : "border-line bg-surface disabled:opacity-50"}`}>
        <span lang="th" className="font-thai text-xl font-bold leading-relaxed">{block.thai}</span>
        {(task.level === 1 || hint) && <span className="text-xs text-muted">{block.roman}</span>}
      </button>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-4 pt-5 text-center">
      <h2 className="text-xl font-bold">Build the sentence</h2>
      <div>
        <p className="text-sm text-muted">{task.scene}</p>
        <p className="mt-1 text-lg font-bold">{task.english}</p>
      </div>
      {result ? (
        <>
          <div role="status" className="space-y-2">
            <p className="font-bold">{result.unknown ? "For review" : valid ?
              result.assisted ? "Correct with a hint" : "Correct!" : "Check the word order"}</p>
            {!valid && !result.unknown && <p className="text-sm text-muted">Your answer: <span lang="th" className="font-thai text-lg">{answer.map(b => b.thai).join("")}</span></p>}
            <p lang="th" className="font-thai text-2xl font-bold leading-relaxed">{shown.map(b => b.thai).join("")}</p>
            <p className="text-sm text-muted">{shown.map(b => b.roman).join(" ")}</p>
            {!muted && <button className="py-2 font-bold underline"
              onClick={() => play(shown.map(b => b.thai).join(""))}>Play sentence</button>}
          </div>
          <p className="rounded-xl bg-brand-soft px-3 py-3 text-left text-sm">{task.tip}</p>
          <dl className="divide-y divide-line text-left">
            {shown.map((block,i) => (
              <div key={i} className="grid grid-cols-2 items-center gap-3 py-2">
                <dt><button lang="th" className="font-thai text-left text-xl leading-relaxed"
                  disabled={muted} onClick={() => play(block.thai)}>{block.thai}</button></dt>
                <dd className="text-sm">{block.meaning}<span className="block text-xs text-muted">{block.role}</span></dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between text-sm">
            <span>{chosen.length} / {solution.length}</span>
            {task.level === 2 && !hint && <button className="py-2 font-bold underline"
              onClick={() => setHint(true)}>Show pronunciation</button>}
            <button className="py-2 font-bold underline disabled:opacity-40" disabled={!chosen.length}
              onClick={() => { stopSpeech(); setChosen([]); }}>Clear</button>
          </div>
          <div role="group" aria-label="Your sentence" className="flex min-h-24 flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line p-2">
            {chosen.map(i => tile(i,true))}
            {Array.from({length: solution.length - chosen.length}, (_,i) =>
              <span aria-hidden="true" key={"slot" + i} className="h-10 w-10 border-b-2 border-line" />)}
          </div>
          <div role="group" aria-label="Word bank" className="flex flex-wrap justify-center gap-2 py-2">
            {pool.map((_,i) => chosen.includes(i) ? null : tile(i,false))}
          </div>
        </>
      )}
      {failed && <p role="alert" className="text-sm text-muted">Thai audio is unavailable.</p>}
      <div className="sticky bottom-0 mt-auto flex items-center justify-between gap-3 border-t border-line bg-background py-4">
        {result ? <button className={primary + " w-full"} onClick={() => { stopSpeech(); onFinish(result); }}>Continue</button> :
          <>
            <button className="py-3 font-bold text-muted underline" onClick={() => check(true, Date.now())}>I don&apos;t know</button>
            <button disabled={!full} className={primary} onClick={() => check(false, Date.now())}>Check</button>
          </>}
      </div>
    </section>
  );
}
