"use client";

import Feedback from "@/components/Feedback";
import { useEffect, useRef, useState } from "react";
import type { Question, Scenario } from "@/lib/marketScenario";
import type { Line, Result } from "@/lib/conversation";
import { speakThai, stopSpeech } from "@/lib/speech";
import { AudioSpeed } from "@/components/AudioSpeed";
import { useAudioMode } from "./AudioMode";
import { assessed, conversationReview, conversationXp } from "@/lib/conversationRewards";
import { useProgress, type ReviewResult } from "@/lib/progress";

const primary = "btn-3d w-full rounded-xl border-brand-dark bg-brand py-3 font-bold text-on-accent disabled:opacity-50";
const option = "rounded-xl border-2 border-line bg-surface px-3 py-2 font-thai text-xl leading-relaxed hover:border-brand disabled:opacity-30";
const link = "py-1 text-sm font-bold underline underline-offset-4";
type Turn = { line: Line; buyer?: boolean };

function Bubble({ line, buyer, play, hidden, locked, hint }: Turn & {
  play?: (text: string) => void;
  hidden?: boolean;
  locked?: boolean;
  hint?: () => void;
}) {
  const [roman, setRoman] = useState(false);
  const [english, setEnglish] = useState(false);
  return <div className={buyer ? "ml-auto max-w-[88%]" : "max-w-[90%]"}>
    <p className="mb-1 text-xs font-bold text-muted">{buyer ? "You" : "🧑‍🌾 Seller"}</p>
    <div className={"rounded-2xl px-4 py-2 " + (buyer ? "rounded-tr-none bg-brand-soft" : "rounded-tl-none border border-line bg-surface")}>
      {hidden ? <p className="font-bold">Listen for the total</p> :
        <p lang="th" className="font-thai text-xl leading-relaxed">{line.thai}</p>}
      {!locked && line.fastRoman && <details className="my-1 text-sm">
        <summary className="cursor-pointer font-bold">Real Thai · {line.speech ? "Fast speech" : "Full price"}</summary>
        <p>Full: {line.roman}</p>
        <p>Fast: {line.fastRoman}</p>
        <p>In 21–29, yîi-sìp can sound like yîip. The spelling stays the same.</p>
        {play && <button className={link} onClick={() => play(line.thai)}>Play full price</button>}
      </details>}
      {roman && <p className="text-sm text-muted">{line.roman}</p>}
      {english && !locked && <p>{line.english}</p>}
      <div className="flex flex-wrap gap-x-3">
        {play && <>
          <button className={link} onClick={() => play(line.speech ?? line.thai)}>Play</button>
        </>}
        {!hidden && <button className={link} aria-expanded={roman} onClick={() => {
          if (!roman) hint?.();
          setRoman(!roman);
        }}>Pronunciation</button>}
        {!locked && <button className={link} aria-expanded={english} onClick={() => {
          if (!english) hint?.();
          setEnglish(!english);
        }}>English</button>}
      </div>
    </div>
  </div>;
}

type Props = { mission: Scenario; exit: () => void; replay: () => void };

export default function MarketChat({ mission, exit, replay }: Props) {
  const { state, completeLesson } = useProgress();
  const [sessionId] = useState(() => crypto.randomUUID());
  const [reviews, setReviews] = useState<ReviewResult[]>([]);
  const { muted, mute, resume } = useAudioMode();
  // Snapshot the timer per turn: expiry must not start audio mid-question.
  const [quiet, setQuiet] = useState(muted);
  const [priceWasRead, setPriceWasRead] = useState(false);
  const [failed, setFailed] = useState(false);
  const reading = quiet || failed;
  const [history, setHistory] = useState<Turn[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [ids, setIds] = useState<string[]>([]);
  const [priceModes, setPriceModes] = useState<Record<number,string>>({});
  const [helped, setHelped] = useState(false);
  const [finished, setFinished] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const step = results.length;
  const {steps, closing, receipt, left, title, icon} = mission.path(ids);
  const question = steps[step];
  const current = question?.seller ?? closing;
  const price = !!question?.price;
  const readPrice = price && (reading || priceWasRead);
  const done = !question;
  const graded = results.filter((_,i) => assessed(steps[i]));
  const audio = current.speech ?? current.thai;

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
    if (!reading && !finished) speakThai(audio, () => setFailed(true));
    return stopSpeech;
  }, [audio, reading, finished, step]);

  function play(text: string, slow = false) {
    speakThai(text, () => setFailed(true), slow ? 0.75 : undefined);
  }

  function append(line: Line) {
    setHistory([...history, { line: current }, { line, buyer: true }]);
    requestAnimationFrame(() => {
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
    });
  }

  function advance(line: Line, result: Result, choice = "", firstAttempt?: string[]) {
    if (price) setPriceModes({...priceModes, [step]:readPrice ? "Reading" : "Listening"});
    setQuiet(muted);
    setPriceWasRead(false);
    const nextIds = [...ids, choice];
    const score = helped && result === "Correct" ? "With help" : result;
    const scores = [...results, score];
    const attempts = [...reviews, ...conversationReview(question, line, score, readPrice, undefined, firstAttempt)];
    // A polite exit can finish the discussion before bag and payment.
    if (scores.length === mission.path(nextIds).steps.length) {
      completeLesson("__conversation__", conversationXp(mission.mode, scores.filter((_,i) => assessed(steps[i]))), sessionId, attempts);
    }
    setIds(nextIds);
    setReviews(attempts);
    append(line);
    setResults(scores);
    setHelped(false);
  }

  if (finished) return <main className="mx-auto max-w-lg px-5 py-10">
    <p className="text-sm font-bold text-muted">At the market · {mission.mode}</p>
    <h1 className="mt-1 text-2xl font-extrabold">{left ? "Conversation complete!" : "Purchase complete!"}</h1>
    <p className="mt-2">{icon} {receipt}</p>
    <section aria-label="Conversation results" className="mt-4 rounded-xl bg-brand-soft p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
        <strong className="text-xl">+{conversationXp(mission.mode, graded)} XP</strong>
        <span>Daily goal: {state.todayXp}/{state.dailyGoal} XP</span>
      </div>
      <div className="my-3 h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-brand" style={{width: Math.min(100, 100 * state.todayXp / Math.max(1,state.dailyGoal)) + "%"}} />
      </div>
      <div className="grid gap-1">
        <span>Independent answers: {graded.filter(r => r === "Correct").length}/{graded.length}</span>
        {(["With help","After retry","Shown"] as const).map(label =>
          <span key={label}>{label}: {graded.filter(r => r === label).length}</span>)}
        <span>For review: {new Set(reviews.filter(r => !r.correct).map(r => r.wordId)).size}</span>
      </div>
    </section>
    <dl className="my-6 divide-y divide-line">
      {results.map((result, i) => <div key={i} className="flex justify-between gap-2 py-3">
        <dt>{steps[i].skill}{steps[i].price && <small className="block text-muted">{priceModes[i]}</small>}</dt>
        <dd className="shrink-0 font-bold">{assessed(steps[i]) ? result : "Your choice"}</dd>
      </div>)}
    </dl>
    <button className={primary} onClick={replay}>Try another order</button>
    <button className={link + " mt-3 w-full"} onClick={exit}>Back to conversations</button>
  </main>;

  return <main className="mx-auto flex h-dvh max-w-xl flex-col">
    <header className="border-b border-line bg-surface px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <button className={link} onClick={exit}>‹ Conversations</button>
        <span className="text-xs font-bold text-muted">{mission.mode} · {step}/{steps.length}</span>
        <Feedback key={step} exercise={`market:${mission.mode}:${step}:${question?.target ?? "closing"}`} />
      </div>
      <h1 className="my-1 font-extrabold">{icon} {title}</h1>
      {failed ? <p role="status" className="text-sm">Thai audio unavailable · Reading mode</p> :
        quiet ? <div className="flex items-center gap-3 text-sm">
          <span>Reading mode</span>
          <button className={link} onClick={() => {
            if (price) setPriceWasRead(true);
            resume();
            setQuiet(false);
          }}>Resume audio</button>
        </div> :
        <div className="flex flex-wrap items-center justify-between gap-1">
          <button className={link} onClick={() => { mute(); setQuiet(true); }}>I can’t listen right now</button>
          <AudioSpeed />
        </div>}
    </header>
    <div ref={log} role="log" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      {[...history, { line: current }].map((turn, i) => {
        const active = turn.line.thai === current.thai;
        const locked = price && active;
        return <Bubble key={i} {...turn} hidden={locked && !readPrice} locked={locked}
          hint={active && !done ? () => setHelped(true) : undefined} play={reading ? undefined : play} />;
      })}
    </div>
    <footer key={step} className="max-h-[48dvh] overflow-y-auto border-t border-line bg-surface px-4 py-3">
      {done ? <button className={primary} onClick={() => setFinished(true)}>View results</button> :
        <Response question={question} guided={mission.mode === "Guided"} hint={() => setHelped(true)} advance={advance} repeat={() => {
          append(mission.base.repeat);
          if (!reading) play(audio, true);
        }} />}
    </footer>
  </main>;
}

function Response({ question: q, guided, advance, repeat, hint }: {
  question: Question; guided: boolean;
  advance: (line: Line, result: Result, choice?: string, firstAttempt?: string[]) => void;
  repeat: () => void; hint: () => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [firstAttempt, setFirstAttempt] = useState<string[]>();
  const [wrong, setWrong] = useState(false);
  const [shown, setShown] = useState(false);
  const [tip, setTip] = useState(false);
  const status = shown ? "Shown" : wrong ? "After retry" : "Correct";
  const model = q.answers.find(a => !a.wrong)!;
  const build = q.build;
  const reveal = wrong || shown || tip;
  function retry() {
    setWrong(true);
    setSelected([]);
  }
  function check() {
    if (!build) return;
    const attempt = selected.map(id => build.tiles[id]);
    const reply = attempt.join("");
    if (reply === model.line.thai) return advance(model.line, status, undefined, firstAttempt);
    if (build.short && reply === build.short.thai) return advance(build.short, status);
    if (!firstAttempt) setFirstAttempt(attempt);
    retry();
  }
  return <>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
      <h2 className="font-bold">{q.prompt}</h2>
      <button className={link} onClick={repeat}>Ask to repeat</button>
    </div>
    {reveal && <div role="status" className="mb-2 rounded-lg bg-brand-soft p-2 text-sm">
      {wrong && !shown && <strong>Try again. </strong>}{q.tip}
      {shown && <p className="font-bold">{model.label ?? model.line.thai} · {model.line.roman}</p>}
    </div>}
    {build ? <>
      <div className="mb-2 flex min-h-12 flex-wrap gap-1 border-b-2 border-dashed border-line pb-1">
        {selected.map(id => <button className={option} key={id} lang="th"
          onClick={() => setSelected(selected.filter(i => i !== id))}>{build.tiles[id]}</button>)}
      </div>
      <div className="mb-3 flex flex-wrap gap-1">
        {build.tiles.map((tile,id) => <button key={id} lang="th" className={option}
          disabled={selected.includes(id) || selected.length === build.order.length}
          onClick={() => setSelected([...selected, id])}>{tile}</button>)}
      </div>
      <button className={primary} disabled={selected.length < build.order.length - (build.short ? 1 : 0)}
        onClick={check}>Check</button>
    </> : <div className="grid grid-cols-2 gap-2">
      {q.answers.map(a => <button key={a.label ?? a.line.thai} className={option}
        onClick={() => a.wrong ? retry() : advance(a.line,status,a.id)}>
        <span lang="th">{a.label ?? a.line.thai}</span>
        {!q.price && (reveal || (guided && a.id)) && <span className="block text-sm text-muted">{a.line.english}</span>}
        {!q.price && reveal && <span className="block text-sm text-muted">{a.line.roman}</span>}
      </button>)}
    </div>}
    <div className="mt-1 flex justify-evenly">
      {!guided && !reveal && <button className={link} onClick={() => {hint(); setTip(true);}}>Hint</button>}
      <button className={link} disabled={shown} onClick={() => setShown(true)}>I don’t know</button>
    </div>
  </>;
}
