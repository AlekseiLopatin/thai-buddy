"use client";

import Feedback from "@/components/Feedback";
import { useEffect, useState } from "react";
import { TONES } from "@/data/alphabet";
import type { QuizQuestion } from "@/lib/letter-quiz";
import { useProgress } from "@/lib/progress";
import { speakThai, stopSpeech } from "@/lib/speech";
import { AudioSpeed } from "@/components/AudioSpeed";
import { MuteNotice, useAudioMode } from "./AudioMode";

const primary = "btn-3d rounded-xl border-brand-dark bg-brand px-6 py-3 font-bold text-on-accent";

export default function Quiz({ title, lessonId, questions, onExit, onFinish }: {
  title: string;
  lessonId: string;
  questions: QuizQuestion[];
  onExit: () => void;
  onFinish: () => void;
}) {
  const { completeLesson } = useProgress();
  const { muted, mute, manualResume } = useAudioMode();
  const [sessionId] = useState(() => crypto.randomUUID());
  const [queue, setQueue] = useState(questions);
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reading, setReading] = useState(muted);
  const [done, setDone] = useState(false);
  const [scores, setScores] = useState<boolean[]>([]);
  const original = queue[pos];
  const q = reading && original.fallback ? original.fallback : original;
  const tones = lessonId === "letters-tones";
  const audio = !q.prompt;
  const example = q.example;
  const correct = picked === q.answer;
  const unknown = checked && picked === null;
  const hits = scores.filter(Boolean).length;
  const xp = hits ? 10 + hits * 2 : 0;
  const blocked = audio && (failed || muted);

  useEffect(() => {
    if (audio && !done && !checked) {
      speakThai(example.exampleThai, () => setFailed(true));
    }
    return stopSpeech;
  }, [audio, example, pos, manualResume, done, checked]);

  function replay() {
    setFailed(false);
    speakThai(example.exampleThai, () => setFailed(true));
  }

  function readInstead(pause: boolean) {
    stopSpeech();
    if (pause) mute();
    setReading(true);
    setPicked(null);
    setFailed(false);
  }

  function check(choice: string | null) {
    if (blocked || checked) return;
    setPicked(choice);
    setChecked(true);
    if (pos >= questions.length) return;
    setScores(prev => [...prev, choice === q.answer]);
    // Each missed letter gets one unscored retry. Tone practice stays at ten.
    if (!tones && choice !== q.answer) setQueue(prev => [...prev, q]);
  }

  function next() {
    if (pos + 1 === queue.length) {
      if (xp) completeLesson(lessonId, xp, sessionId);
      setDone(true);
      return;
    }
    setPos(pos + 1);
    setReading(muted);
    setPicked(null);
    setChecked(false);
    setFailed(false);
  }

  if (done) return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-5 px-6 text-center">
      <h1 className="text-2xl font-extrabold">{title} results</h1>
      <p>First try: {hits}/{scores.length} · +{xp} XP</p>
      {tones && <dl className="divide-y divide-line">
        {TONES.map(t => {
          const attempts = scores.filter((_, i) => queue[i].example.id === t.id);
          return <div key={t.id} className="flex justify-between py-3">
            <dt>{t.name}</dt><dd>{attempts.filter(Boolean).length}/{attempts.length}</dd>
          </div>;
        })}
      </dl>}
      <button className={primary} onClick={onFinish}>Continue</button>
    </main>
  );

  return (
    <div className="mx-auto flex min-h-svh max-w-xl flex-col">
      <header className="flex flex-wrap items-center gap-2 px-4 py-3 font-bold">
        <button onClick={onExit} className="p-2 text-xl text-muted" aria-label="Exit">✕</button>
        <span className="mr-auto">{title}</span>
        <Feedback key={pos} exercise={lessonId + ":" + example.id + ":" + example.exampleThai} />
        <span>{pos < questions.length ? (pos + 1) + " / " + questions.length : "Retry"}</span>
      </header>
      <MuteNotice />
      <main className="flex flex-1 flex-col gap-3 px-5 pb-4 text-center">
        <h1 className="text-lg font-bold">{q.title}</h1>
        {audio ? (
          <div className="flex flex-col items-center gap-2">
            {!muted && <button className="rounded-full border-2 border-brand px-6 py-3 font-bold"
              onClick={replay}>{failed ? "Try audio again" : "Play audio"}</button>}
            {!muted && <AudioSpeed />}
            {blocked && !checked && <p role="alert">{muted ? "Tone practice needs audio." : "Thai audio is unavailable."}</p>}
            {!checked && (tones ?
              <button className="py-2 underline" onClick={() => {
                if (!blocked) mute();
                onExit();
              }}>{blocked ? "Back to letters" : "I can't listen right now"}</button> :
              <div className="flex flex-wrap justify-center gap-4 text-sm font-bold underline">
                <button className="py-2" onClick={() => readInstead(false)}>Read instead</button>
                <button className="py-2" onClick={() => readInstead(true)}>Mute for 15 minutes</button>
              </div>)}
          </div>
        ) : <p lang="th" className="font-thai text-6xl leading-relaxed">{q.prompt}</p>}
        {(!blocked || checked) && <div className="grid gap-3">
          {q.options.map(option => {
            const color = checked && option === q.answer ? "border-brand bg-brand-soft" :
              picked === option ? checked ? "border-danger bg-error-soft" : "border-brand bg-brand-soft"
                : "border-line bg-surface";
            return <button key={option} disabled={checked} onClick={() => setPicked(option)}
              className={`btn-3d rounded-xl border-2 py-3 font-bold ${q.fallback ? "font-thai text-2xl" : "text-lg"} ${color}`}>
              {option}
            </button>;
          })}
        </div>}
      </main>
      {(!blocked || checked) && <footer className="sticky bottom-0 border-t-2 border-line bg-background px-5 py-4">
        {checked ? (
          <div className="space-y-2 text-center" role="status">
            <p className="font-bold">{correct ? "Correct!" : unknown ? "Answer:" : "Correct answer:"} {q.answer}</p>
            <p><span lang="th" className="font-thai text-xl">{example.exampleThai}</span> · {example.exampleRoman} · {example.exampleEn}</p>
            <p className="text-sm text-muted">{"mark" in example ? example.mark : example.name + " · " + example.hint}</p>
            <button className={primary + " w-full"} onClick={next}>Continue</button>
          </div>
        ) : <div className="flex items-center justify-between">
          <button className="py-3 font-bold text-muted underline" onClick={() => check(null)}>I don&apos;t know</button>
          <button className={primary} disabled={!picked} onClick={() => check(picked)}>Check</button>
        </div>}
      </footer>}
    </div>
  );
}
