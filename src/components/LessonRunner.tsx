"use client";

import Feedback from "@/components/Feedback";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Exercise, lessonStats, pairRetries, replaceListening, retryLater, sessionExercises, skillOf } from "@/lib/exercises";
import { schedules } from "@/lib/srs";
import { speakThai, stopSpeech } from "@/lib/speech";
import { AudioSpeed } from "@/components/AudioSpeed";
import { MuteNotice, useAudioMode } from "./AudioMode";
import { ReviewResult, useProgress } from "@/lib/progress";
import { Gender, Word } from "@/lib/types";
import { displayThai } from "@/lib/polite";
import MatchPairs from "./MatchPairs";
import BuildSentence from "./BuildSentence";
import { BUILDERS, type Builder } from "@/data/builders";
import { renderSentence } from "@/data/sentences";
import { SHORT_TWENTIES } from "@/data/market";
import SpokenExamples from "./SpokenExamples";
import { SyncStatus } from "./ProgressBoundary";

type Phase = "teach" | "quiz";

export default function LessonRunner({
  words,
  lessonId,
  title,
  teach,
  reviewAt,
  reviewBuilders,
}: {
  words: Word[];
  lessonId?: string;
  title: string;
  teach: boolean;
  reviewAt?: number;
  reviewBuilders?: Builder[];
}) {
  const router = useRouter();
  const { state, completeLesson } = useProgress();
  const [sessionId] = useState(() => crypto.randomUUID());
  const gender = state.gender;

  const { muted, mute, manualResume } = useAudioMode();
  const reviewCards = reviewAt === undefined ? undefined : state.srs;

  const [phase, setPhase] = useState<Phase>(teach ? "teach" : "quiz");
  const [teachIdx, setTeachIdx] = useState(0);
  const [queue, setQueue] = useState<Exercise[]>(() => {
    const initial = sessionExercises(words, state.srs, reviewAt);
    if (!muted) return initial;
    const available = reviewCards ? initial.filter(e =>
      skillOf(e.kind) !== "listening" || !schedules(reviewCards[e.word.id]).reading) : initial;
    return replaceListening(available, 0, reviewCards);
  });
  const [pos, setPos] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const [skipOpen, setSkipOpen] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [results, setResults] = useState<ReviewResult[]>([]);
  const [done, setDone] = useState(false);

  const builders = reviewBuilders ?? BUILDERS.filter(task => task.lessonId === lessonId);
  const total = queue.length + builders.length;
  const builder = builders[pos - queue.length];
  const ex = queue[pos];
  const context = reviewAt !== undefined ? "review" : "lesson:" + lessonId;

  const teachingText = phase === "teach" ? displayThai(words[teachIdx], gender).thai : null;
  const listening = phase === "quiz" && !done && !checked && !builder && skillOf(ex.kind) === "listening";

  useEffect(() => {
    // speakThai checks the shared deadline. Expiry alone is not a new prompt.
    if (teachingText) speakThai(teachingText);
    else if (listening) speakThai(ex.priceAudio ?? displayThai(ex.word, gender).thai, () => setAudioError(true));
    return stopSpeech;
  }, [teachingText, ex, gender, manualResume, listening]);

  function readInstead(pause: boolean) {
    stopSpeech();
    if (pause) mute();
    setQueue(q => replaceListening(q, pos, reviewCards));
    setSelected(null);
    setAudioError(false);
    setSkipOpen(false);
  }

  // ---- Teach phase (TEFL "presentation"): meet each word before practice ----
  if (phase === "teach") {
    const w = words[teachIdx];
    const d = displayThai(w, gender);
    const last = teachIdx >= words.length - 1;
    return (
      <Shell title={title} exercise={context + ":teach:" + w.id} top={<TeachProgress idx={teachIdx} total={words.length} />}>
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <p className="text-sm font-bold uppercase tracking-wide text-muted">New word</p>
          <button
            disabled={muted}
            onClick={() => speakThai(d.thai)}
            className="flex max-w-full flex-col items-center gap-3 rounded-3xl border-2 border-line px-5 py-6 sm:px-10 sm:py-8 active:scale-95"
          >
            <span className={w.category === "Numbers" || w.category === "Prices" ? "text-3xl font-bold sm:text-5xl" : "text-7xl"}>{w.emoji}</span>
            <span lang="th" className="font-thai max-w-full text-3xl font-bold leading-relaxed [overflow-wrap:anywhere] sm:text-4xl">{d.thai}</span>
            <span className="text-base text-muted">{d.roman} {!muted && "🔊"}</span>
            <span className="text-xl font-extrabold">{w.en}</span>
          </button>
          {w.usage && <p className="max-w-sm pb-4 text-center text-sm leading-relaxed text-muted">{w.usage}</p>}
          <SpokenExamples key={w.id} word={w} gender={gender} />
        </div>
        <Footer>
          <span className="text-sm text-muted">{muted ? "Reading mode" : "Tap the card to hear it"}</span>
          <PrimaryBtn
            onClick={() => (last ? setPhase("quiz") : setTeachIdx((i) => i + 1))}
          >
            {last ? "Start practice" : "Next"}
          </PrimaryBtn>
        </Footer>
      </Shell>
    );
  }

  // ---- Done ----
  if (done) {
    const stats = lessonStats(results);
    const title = !results.length ? "Audio deferred" : stats.unknown === results.length ? "Saved for review" :
      !lessonId ? "Review complete" : stats.strong ? "Lesson completed" :
      stats.passed ? "Completed · Needs practice" : "Practice recommended";
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <div className="flex gap-3">
          <Stat label="XP" value={`+${stats.xp}`} color="text-gold" />
          <Stat label="First-try accuracy" value={`${stats.accuracy}%`} color="text-brand" />
        </div>
        <dl className="w-full max-w-xs divide-y divide-line text-left text-sm">
          {stats.breakdown.map(({ skill, correct, total }) => (
            <div key={skill} className="flex justify-between py-3">
              <dt className="capitalize">{skill}</dt>
              <dd className={total ? "font-bold" : "text-muted"}>{total ? `${correct}/${total}` : "Not assessed"}</dd>
            </div>
          ))}
          {stats.builds.total > 0 && <div className="flex justify-between py-3">
            <dt>Correct without extra hints</dt><dd className="font-bold">{stats.builds.independent}/{stats.builds.total}</dd>
          </div>}
          {stats.builds.assisted > 0 && <div className="flex justify-between py-3">
            <dt>Hints used</dt><dd>{stats.builds.assisted}</dd>
          </div>}
          {stats.unknown > 0 && <div className="flex justify-between py-3">
            <dt>I don&apos;t know</dt><dd className="font-bold">{stats.unknown}</dd>
          </div>}
          <div className="flex justify-between py-3">
            <dt>Words to review</dt><dd className="font-bold">{stats.review}</dd>
          </div>
        </dl>
        <button
          onClick={() => {
            router.replace("/learn");
          }}
          className="btn-3d w-full max-w-xs rounded-2xl border-brand-dark bg-brand px-6 py-3 text-lg font-extrabold text-on-accent"
        >
          Continue →
        </button>
        <SyncStatus />
      </main>
    );
  }

  function finish(updated: ReviewResult[]) {
    if (updated.length) completeLesson(lessonId ?? "__review__", lessonStats(updated).xp, sessionId, updated);
    setDone(true);
  }

  if (builder) {
    return (
      <Shell title={title} exercise={context + ":" + builder.id} top={<TeachProgress idx={pos} total={total} />} onExit={() => router.replace("/learn")}>
        <BuildSentence key={builder.id} task={builder} gender={gender} onFinish={result => {
          const updated = [...results, result];
          setResults(updated);
          if (pos + 1 === total) finish(updated);
          else setPos(pos + 1);
        }} />
      </Shell>
    );
  }

  const isCorrect = selected === ex.word.id;

  const unknown = checked && selected === null;
  const solution = displayThai(ex.word, gender);

  function check(choice: string | null) {
    if (checked || (listening && audioError)) return;
    setSelected(choice);
    setChecked(true);
    const correct = choice === ex.word.id;
    // Record each independent exercise once, never its prompted corrections.
    if (!ex.retry && !ex.practiceOnly) {
      const result = { wordId: ex.word.id, skill: skillOf(ex.kind), correct, unknown: choice === null, at: Date.now() };
      setResults(r => [...r, result]);
    }
    if (!correct && !ex.practiceOnly && !(ex.retry && choice === null)) setQueue(q => retryLater(q, pos));
    setAudioError(false);
    setSkipOpen(false);
  }

  function next(pairs: ReviewResult[] = []) {
    stopSpeech();
    const updated = pairs.length ? [...results, ...pairs] : results;
    const pending = pairs.length ? [...queue, ...pairRetries(pairs, ex.options)] : queue;
    if (pairs.length) setResults(updated);
    if (pos + 1 >= pending.length + builders.length) {
      finish(updated);
      return;
    }
    setQueue(muted ? replaceListening(pending, pos + 1, reviewCards) : pending);
    setPos(pos + 1);
    setSelected(null);
    setChecked(false);
  }

  return (
    <Shell
      title={title}
      exercise={context + ":" + ex.kind + ":" + (ex.kind === "pairs" ? ex.options.map(w => w.id).join(",") : ex.word.id)}
      top={
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${(pos / total) * 100}%` }}
          />
        </div>
      }
      onExit={() => router.replace("/learn")}
    >
      {ex.kind === "pairs" ? (
        <MatchPairs words={ex.options} gender={gender} onFinish={next} />
      ) : <>
        {ex.practiceOnly && <p className="text-center text-sm text-muted">Extra reading · No XP · Audio still due</p>}
        <Prompt ex={ex} gender={gender} onReplay={() => {
          setAudioError(false);
          speakThai(ex.priceAudio ?? displayThai(ex.word, gender).thai, () => setAudioError(true));
        }} />
        {listening && !muted && (
          <div className="mb-4 flex flex-col items-center gap-2 text-center text-sm">
            {audioError && <p role="alert">Thai audio is unavailable. Try replaying or switch to reading.</p>}
            {skipOpen || audioError ? (
              <div className="flex flex-wrap justify-center gap-2">
                <button className="rounded-xl border border-line bg-surface px-3 py-3 font-bold" onClick={() => readInstead(false)}>Skip this exercise</button>
                <button className="rounded-xl border border-line bg-surface px-3 py-3 font-bold" onClick={() => readInstead(true)}>Mute for 15 minutes</button>
              </div>
            ) : (
              <button className="px-4 py-2 font-semibold underline" onClick={() => { stopSpeech(); setSkipOpen(true); }}>
                I can&apos;t listen right now
              </button>
            )}
          </div>
        )}
        {checked && ex.sentence ? <SentenceAnswer ex={ex} gender={gender} /> :
          <Options ex={ex} gender={gender} selected={selected} checked={checked} onSelect={setSelected} />}
        <Footer tone={checked && !unknown ? (isCorrect ? "good" : "bad") : "neutral"}>
          {checked && ex.priceAudio ? (
            <div role="status" className="min-w-0 text-sm">
              <p className="font-bold">฿{ex.word.emoji} · <span className="font-thai text-lg leading-relaxed" lang="th">{ex.word.thai}บาท</span></p>
              <p>{ex.word.roman} bàat</p>
              {SHORT_TWENTIES[ex.word.id] && <p>Fast: {SHORT_TWENTIES[ex.word.id].roman} bàat</p>}
            </div>
          ) : checked && ex.sentence ? (
            <span className="font-bold">{isCorrect ? "Correct!" : unknown ? "For review" : "Try again later"}</span>
          ) : unknown ? (
            <div role="status" className="min-w-0 text-sm [overflow-wrap:anywhere]">
              <p lang="th" className="font-thai text-xl font-bold leading-relaxed">{solution.thai}</p>
              <p>{solution.roman} · <strong>{ex.word.en}</strong></p>
              {ex.word.usage && <p className="mt-1 text-muted">{ex.word.usage}</p>}
              <p className="mt-1 font-bold">{ex.retry ? "Saved for spaced review" : "Try again later in this session"}</p>
            </div>
          ) : checked ? (
            <span className={`font-extrabold ${isCorrect ? "text-brand-dark" : "text-danger"}`}>
              {isCorrect ? "Nice! 🎉" : `Answer: ${ex.word.en}`}
            </span>
          ) : (
            <button className="py-3 font-bold text-muted underline" disabled={listening && audioError}
              onClick={() => check(null)}>I don&apos;t know</button>
          )}
          {checked ? (
            <PrimaryBtn onClick={() => next()}>Continue</PrimaryBtn>
          ) : (
            <PrimaryBtn onClick={() => check(selected)} disabled={selected === null || (listening && audioError)}>
              Check
            </PrimaryBtn>
          )}
        </Footer>
      </>}
    </Shell>
  );
}

function SentenceAnswer({ ex, gender }: { ex: Exercise; gender: Gender }) {
  const { muted } = useAudioMode();
  const [failed, setFailed] = useState(false);
  const line = ex.sentence!;
  const solution = renderSentence(line, gender);
  return (
    <section role="status" className="space-y-2 border-t border-line py-4 text-center">
      <p className="font-thai text-2xl font-bold leading-relaxed" lang="th">{solution.thai}</p>
      <p className="text-sm text-muted">{solution.roman}</p>
      <p className="font-bold">{line.english}</p>
      <p className="text-sm">{line.note}</p>
      {!muted && <button className="py-2 font-bold underline"
        onClick={() => speakThai(solution.thai, () => setFailed(true))}>Play sentence</button>}
      {failed && <p>Thai audio is unavailable.</p>}
    </section>
  );
}

function Prompt({ ex, gender, onReplay }: { ex: Exercise; gender: Gender; onReplay: () => void }) {
  const { muted } = useAudioMode();
  const d = displayThai(ex.word, gender);
  if (ex.sentence) {
    return (
      <PromptShell title="Complete the sentence">
        <div className="space-y-2 text-center">
          <p className="text-sm text-muted">{ex.sentence.scene}</p>
          <p className="text-lg font-bold">{ex.sentence.english}</p>
          <p lang="th" className="font-thai text-3xl leading-relaxed">{renderSentence(ex.sentence, gender).prompt}</p>
        </div>
      </PromptShell>
    );
  }
  if (ex.kind === "pickImage") {
    return (
      <PromptShell title="Tap the matching picture">
        <button
          disabled={muted}
          onClick={() => speakThai(d.thai)}
          className="flex flex-col items-center gap-1 rounded-3xl border-2 border-line px-10 py-6 active:scale-95"
        >
          <span className="font-thai text-5xl font-bold leading-relaxed">{d.thai}</span>
          {!muted && <span aria-hidden="true">🔊</span>}
        </button>
      </PromptShell>
    );
  }
  if (ex.kind === "pickEnglish") {
    if (ex.priceAudio) return (
      <PromptShell title="How much is it?">
        <span lang="th" className="font-thai text-center text-3xl font-bold leading-relaxed">{d.thai}บาท</span>
        {SHORT_TWENTIES[ex.word.id] && <span>Fast speech: {SHORT_TWENTIES[ex.word.id].roman} bàat</span>}
      </PromptShell>
    );
    return (
      <PromptShell title="What does this mean?">
        <span lang="th" className="font-thai text-center text-4xl font-bold leading-relaxed">{d.thai}</span>
      </PromptShell>
    );
  }
  if (ex.kind === "pickThai") {
    return (
      <PromptShell title="Choose the Thai word">
        <div className="flex flex-col items-center gap-2">
          {ex.word.category !== "Numbers" && ex.word.category !== "Prices" && <span className="text-7xl">{ex.word.emoji}</span>}
          <span className="text-3xl font-extrabold capitalize">{ex.word.en}</span>
        </div>
      </PromptShell>
    );
  }
  return (
    <PromptShell title={ex.priceAudio ? "What price did you hear?" : ex.kind === "listenEnglish" ? "What does the audio mean?" : "What did you hear?"}>
      <button
        onClick={onReplay}
        className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-brand bg-brand-soft text-5xl active:scale-95"
        aria-label="Play audio"
      >
        🔊
      </button>
      <AudioSpeed />
    </PromptShell>
  );
}

function Options({
  ex,
  gender,
  selected,
  checked,
  onSelect,
}: {
  ex: Exercise;
  gender: Gender;
  selected: string | null;
  checked: boolean;
  onSelect: (id: string) => void;
}) {
  const showImages = ex.kind === "pickImage";
  return (
    <div className={`grid gap-3 pb-4 ${showImages ? "grid-cols-2" : "grid-cols-1"}`}>
      {ex.options.map((opt: Word) => {
        const isPicked = selected === opt.id;
        const isAnswer = opt.id === ex.word.id;
        let cls = "border-line bg-surface";
        if (checked) {
          if (isAnswer) cls = "border-brand bg-brand-soft";
          else if (isPicked) cls = "border-danger bg-error-soft";
          else cls = "border-line bg-surface opacity-50";
        } else if (isPicked) {
          cls = "border-brand bg-brand-soft";
        }
        return (
          <button
            key={opt.id}
            onClick={() => !checked && onSelect(opt.id)}
            disabled={checked}
            className={`btn-3d flex flex-col items-center justify-center gap-1 rounded-2xl border-2 font-bold ${cls} ${
              showImages ? "py-4" : "px-4 py-3 text-lg"
            }`}
          >
            {/* Pictures always carry an English label so icons are never ambiguous. */}
            {ex.kind === "pickImage" && (
              <>
                <span className="text-5xl">{opt.emoji}</span>
                <span className="max-w-full text-sm font-bold capitalize text-muted [overflow-wrap:anywhere]">{opt.en}</span>
              </>
            )}
            {(ex.kind === "pickEnglish" || ex.kind === "listenEnglish") && <span className="capitalize">{ex.priceAudio ? "฿" + opt.emoji : opt.en}</span>}
            {ex.sentence && <span lang="th" className="font-thai text-2xl">{opt.thai}</span>}
            {(ex.kind === "pickThai" || ex.kind === "listen") && (
              <span className="font-thai text-2xl">{displayThai(opt, gender).thai}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- chrome ---------------- */

function Shell({
  title,
  exercise,
  top,
  onExit,
  children,
}: {
  title: string;
  exercise: string;
  top: React.ReactNode;
  onExit?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-4">
        <button
          onClick={onExit ?? (() => history.back())}
          className="text-2xl text-muted"
          aria-label="Exit"
        >
          ✕
        </button>
        {top}
        <Feedback key={exercise} exercise={exercise} />
      </div>
      <MuteNotice />
      <p className="mx-auto mt-1 w-full max-w-xl px-5 text-xs font-bold uppercase tracking-wide text-muted">
        {title}
      </p>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5">{children}</main>
    </div>
  );
}

function PromptShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <h2 className="text-center text-lg font-bold text-muted">{title}</h2>
      {children}
    </div>
  );
}

function Footer({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "good" | "bad";
}) {
  const border =
    tone === "good" ? "border-brand bg-brand-soft" : tone === "bad" ? "border-danger bg-error-soft" : "border-line";
  return (
    <footer className={`sticky bottom-0 border-t-2 bg-background ${border}`}>
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4 px-5 py-4">
        {children}
      </div>
    </footer>
  );
}

function PrimaryBtn({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="btn-3d rounded-2xl border-brand-dark bg-brand px-8 py-3 font-extrabold text-on-accent"
    >
      {children}
    </button>
  );
}

function TeachProgress({ idx, total }: { idx: number; total: number }) {
  return (
    <div className="h-4 flex-1 overflow-hidden rounded-full bg-line">
      <div
        className="h-full rounded-full bg-gold transition-all"
        style={{ width: `${((idx + 1) / total) * 100}%` }}
      />
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-2xl border-2 border-line px-4 py-3">
      <p className="text-xs font-bold uppercase text-muted">{label}</p>
      <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
    </div>
  );
}
