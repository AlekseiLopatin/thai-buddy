"use client";

import Feedback from "@/components/Feedback";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MuteNotice, useAudioMode } from "@/components/AudioMode";
import { UNITS } from "@/data/curriculum";
import { count, makeTest, nextStep, type Outcome, type Question } from "@/lib/diagnostic";
import { displayThai } from "@/lib/polite";
import { useProgress } from "@/lib/progress";
import { speakThai, stopSpeech } from "@/lib/speech";
import { AudioSpeed } from "@/components/AudioSpeed";
import type { Gender, Level } from "@/lib/types";

const primary = "btn-3d w-full rounded-2xl border-brand-dark bg-brand px-5 py-3 font-bold text-on-accent";

export default function Diagnostic() {
  const router = useRouter();
  const { state, hydrated, setPlacement } = useProgress();
  const [test] = useState(makeTest);
  const [answers, setAnswers] = useState<Outcome[]>([]);
  const step = nextStep(answers);

  useEffect(() => {
    if (hydrated && !state.name) router.replace("/");
  }, [hydrated, state.name, router]);
  if (!hydrated || !state.name) return null;

  function start(level: Level) {
    // Retaking the test is navigation, not a reset of earned course progress.
    if ("level" in step) setPlacement(step.level);
    router.replace("/learn#" + UNITS.find(unit => unit.level === level)!.id);
  }

  if ("level" in step) {
    const unit = UNITS.find(unit => unit.level === step.level)!;
    return (
      <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-5 px-6 py-8 text-center">
        <h1 className="text-lg font-bold text-muted">Your recommended starting point</h1>
        <h2 className="text-3xl font-extrabold">{unit.title}</h2>
        <p>Course level {step.level} of 5 · All topics are open</p>
        <dl className="divide-y divide-line">
          {(["correct", "incorrect", "unknown"] as const).map(outcome => (
            <div key={outcome} className="flex justify-between py-3">
              <dt>{outcome === "unknown" ? "I don't know" : outcome === "correct" ? "Correct" : "Incorrect"}</dt>
              <dd className="font-bold">{count(answers, outcome)}</dd>
            </div>
          ))}
        </dl>
        <button className={primary} onClick={() => start(step.level)}>Start recommended lessons</button>
        {step.level > 1 && <button className="py-2 font-bold underline" onClick={() => start(1)}>Start from the beginning</button>}
        {state.placed && <Link href="/profile">Back to profile</Link>}
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col gap-4 px-5 py-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-muted">
        <span>Question {answers.length + 1} · Up to 15</span>
        <Feedback key={answers.length} exercise={`diagnostic:${step.block}:${step.index}:${test[step.block][step.index].word.id}`} />
        <Link href={state.placed ? "/profile" : "/"}>Exit</Link>
      </div>
      {!answers.length && <p className="text-center text-sm text-muted">Not sure? Choose “I don&apos;t know” instead of guessing.</p>}
      <MuteNotice />
      <Item key={answers.length} q={test[step.block][step.index]} gender={state.gender}
        onNext={answer => setAnswers([...answers, answer])} />
    </main>
  );
}

function Item({ q, gender, onNext }: { q: Question; gender: Gender; onNext: (answer: Outcome) => void }) {
  const { muted, mute } = useAudioMode();
  const [read, setRead] = useState(muted);
  const [failed, setFailed] = useState(false);
  const [skip, setSkip] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const answer = displayThai(q.word, gender);
  const listening = q.kind === "listening" && !read;
  const thaiOptions = q.kind === "recall" || q.kind === "situation";
  const outcome = picked === null ? null : picked === "unknown" ? "unknown" :
    picked === q.word.id ? "correct" : "incorrect";

  useEffect(() => {
    if (listening && !outcome) speakThai(answer.thai, () => setFailed(true));
    return stopSpeech;
  }, [listening, answer.thai, outcome]);

  function switchToReading(pause: boolean) {
    stopSpeech();
    if (pause) mute();
    setRead(true);
  }

  return (
    <>
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <h1 className="text-lg font-bold">{q.prompt ?? (listening ? "What did you hear?" :
          thaiOptions ? "Choose the Thai word" : "What does this mean?")}</h1>
        {listening ? (
          <>
            <button className="rounded-full border-2 border-brand px-6 py-3 font-bold" onClick={() => {
              setFailed(false);
              speakThai(answer.thai, () => setFailed(true));
            }}>Play audio</button>
            <AudioSpeed />
            {!outcome && (failed || skip ? (
              <div className="flex flex-wrap justify-center gap-3 text-sm">
                {failed && <p role="alert" className="w-full">Thai audio is unavailable.</p>}
                <button className="py-2 underline" onClick={() => switchToReading(false)}>Read instead</button>
                <button className="py-2 underline" onClick={() => switchToReading(true)}>Mute for 15 minutes</button>
              </div>
            ) : <button className="py-2 text-sm underline" onClick={() => { stopSpeech(); setSkip(true); }}>I can&apos;t listen right now</button>)}
          </>
        ) : !thaiOptions ? (
          <span lang="th" className="font-thai text-4xl font-bold leading-relaxed">{answer.thai}</span>
        ) : !q.prompt && <p className="text-2xl font-bold">{q.word.en}</p>}
      </div>
      <div className="grid gap-3">
        {q.options.map(opt => {
          const color = outcome && opt.id === q.word.id ? "border-brand bg-brand-soft" :
            picked === opt.id ? "border-danger bg-error-soft" : "border-line bg-surface";
          return (
            <button key={opt.id} disabled={!!outcome || (listening && failed)}
              onClick={() => setPicked(opt.id)}
              className={`btn-3d rounded-2xl border-2 px-3 py-3 font-bold ${color} ${thaiOptions ? "font-thai text-xl" : "text-lg"}`}>
              {thaiOptions ? displayThai(opt, gender).thai : opt.en}
            </button>
          );
        })}
      </div>
      {outcome ? (
        <div className="sticky bottom-0 space-y-3 bg-background py-3 text-center">
          <p role="status"><span lang="th" className="font-thai text-xl">{answer.thai}</span> · {answer.roman} · {q.word.en}</p>
          <button className={primary} onClick={() => onNext(outcome)}>Continue</button>
        </div>
      ) : <button className="py-3 font-bold text-muted underline" disabled={listening && failed}
        onClick={() => setPicked("unknown")}>I don&apos;t know</button>}
    </>
  );
}
