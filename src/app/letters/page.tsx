"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import Quiz from "@/components/Quiz";
import { useProgress } from "@/lib/progress";
import { CONSONANTS, Letter, TONES, VOWELS } from "@/data/alphabet";
import { WORD_BY_ID } from "@/data/words";
import { speakThai, stopSpeech } from "@/lib/speech";
import { useAudioMode } from "@/components/AudioMode";

import { letterQuestions, toneQuestions } from "@/lib/letter-quiz";

type Mode = null | "consonants" | "vowels" | "tones";

export default function LettersPage() {
  const { state, hydrated } = useProgress();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const { muted } = useAudioMode();

  // Stop reference audio before the incoming quiz starts its own prompt.
  useLayoutEffect(() => {
    if (mode === null) return stopSpeech;
  }, [mode]);

  useEffect(() => {
    if (hydrated && (!state.name || !state.placed)) router.replace("/");
  }, [hydrated, state.name, state.placed, router]);

  if (!hydrated || !state.placed) return null;

  if (mode === "consonants")
    return <Quiz title="Consonants" lessonId="letters-consonants" questions={letterQuestions(CONSONANTS)} onExit={() => setMode(null)} onFinish={() => setMode(null)} />;
  if (mode === "vowels")
    return <Quiz title="Vowels" lessonId="letters-vowels" questions={letterQuestions(VOWELS)} onExit={() => setMode(null)} onFinish={() => setMode(null)} />;
  if (mode === "tones")
    return <Quiz title="Tone trainer" lessonId="letters-tones" questions={toneQuestions()} onExit={() => setMode(null)} onFinish={() => setMode(null)} />;

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-5">
        <h1 className="mb-1 text-2xl font-extrabold">ก Thai script</h1>
        <p className="mb-6 text-sm text-muted">
          English sounds are approximations. Consonant hints describe initial sounds.
        </p>

        <PronunciationGuide />
        <div className="mb-6 flex items-center gap-3">
          <h2 className="mr-auto font-bold">Tone trainer</h2>
          <a href="#tones" className="px-2 py-3 font-bold underline">Learn</a>
          <button className="btn-3d rounded-xl border-brand-dark bg-brand px-4 py-2 font-bold text-on-accent"
            onClick={() => setMode("tones")}>Practice tones</button>
        </div>

        {/* Consonants */}
        <Section
          title="Consonants"
          subtitle={`all ${CONSONANTS.length} consonants`}
          onPractice={() => setMode("consonants")}
        >
          {CONSONANTS.map((l) => (
            <LetterCard key={l.id} l={l} />
          ))}
        </Section>

        {/* Vowels */}
        <Section
          title="Vowels"
          subtitle={`${VOWELS.length} key vowels`}
          onPractice={() => setMode("vowels")}
        >
          {VOWELS.map((l) => (
            <LetterCard key={l.id} l={l} />
          ))}
        </Section>

        {/* Tones */}
        <div id="tones" className="mb-4 mt-8 scroll-mt-20 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold">Tones</h2>
            <p className="text-sm text-muted">Thai has 5 tones — same syllable, different meaning</p>
          </div>
          <button
            onClick={() => setMode("tones")}
            className="btn-3d rounded-xl border-brand-dark bg-brand px-4 py-2 text-sm font-extrabold text-on-accent"
          >
            Train
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {TONES.map((t) => (
            <button
              key={t.id}
              disabled={muted}
              onClick={() => speakThai(t.exampleThai)}
              className="flex items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-left enabled:active:scale-[0.99] disabled:cursor-not-allowed disabled:border-dashed"
            >
              <span className="font-thai text-3xl font-bold">{t.exampleThai}</span>
              <div className="flex-1">
                <p className="font-extrabold">
                  {t.name} <span className="font-normal text-muted">· {t.thaiName}</span>
                </p>
                <p className="text-xs text-muted">{t.mark}</p>
                <p className="text-xs text-muted">{t.exampleRoman} — {t.exampleEn} {muted ? "🔇" : "🔊"}</p>
              </div>
            </button>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

function PronunciationGuide() {
  const { muted } = useAudioMode();
  return (
    <details className="mb-6 border-y border-line py-3">
      <summary className="cursor-pointer py-1 font-extrabold">Pronunciation Guide</summary>
      <div className="space-y-4 pt-3 text-sm leading-relaxed">
        <section>
          <h2 className="font-bold">Tone changes meaning</h2>
          <p className="text-muted">No accent means mid tone. An accent marks the tone of the whole syllable, not stress. Hyphens separate syllables.</p>
          <div className="mt-2 divide-y divide-line">
            {TONES.map(tone => (
              <button key={tone.id} type="button" disabled={muted} onClick={() => speakThai(tone.exampleThai)}
                className="grid w-full grid-cols-[3rem_4rem_1fr_auto] items-center py-1 text-left enabled:hover:bg-brand-soft disabled:cursor-not-allowed"
                aria-label={`Play ${tone.name} tone: ${tone.exampleRoman}`}>
                <span lang="th" className="font-thai text-xl leading-loose">{tone.exampleThai}</span>
                <b>{tone.exampleRoman}</b>
                <span>{tone.name}</span>
                <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2 className="font-bold">Short and long vowels</h2>
          <p>Hold a doubled vowel longer. For example, <b>i</b> is a quick ee and <b>ii</b> is a sustained ee.</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="font-bold">a / aa</dt><dd>ah, as in father</dd>
            <dt className="font-bold">u / uu</dt><dd>oo, as in food</dd>
            <dt className="font-bold">ue / uue</dt><dd>oo with unrounded lips</dd>
            <dt className="font-bold">e / ee</dt><dd>the start of ay, held steady</dd>
            <dt className="font-bold">ae / aae</dt><dd>a, as in cat</dd>
            <dt className="font-bold">o / oo</dt><dd>the start of oh, held steady</dd>
            <dt className="font-bold">aw / aaw</dt><dd>aw, as in saw</dd>
            <dt className="font-bold">oe / ooe</dt><dd>roughly like bird without the r</dd>
          </dl>
          <p className="mt-2 text-muted">In ia, uea and ua, glide into ah in one syllable. In <span lang="th">แบบ</span> (bàaep, style), hold the aae sound before closing your lips for p.</p>
        </section>
        <section>
          <h2 className="font-bold">Compare ua, uea and uue</h2>
          <div className="mt-2 divide-y divide-line">
            {[
              { word: WORD_BY_ID.head, sound: "ua", hint: "Round your lips for oo, then glide to ah." },
              { word: WORD_BY_ID.stall_deal, sound: "uea", hint: "In the last syllable, start with unrounded lips and glide to ah." },
              { word: WORD_BY_ID.hand, sound: "uue", hint: "Keep your lips unrounded and hold the sound. No glide." },
            ].map(({ word, sound, hint }) => (
              <button key={word.id} type="button" disabled={muted} onClick={() => speakThai(word.thai)}
                className="grid w-full grid-cols-[3rem_1fr_auto] items-center gap-x-2 py-2 text-left enabled:hover:bg-brand-soft disabled:cursor-not-allowed"
                aria-label={`Play ${sound}: ${word.roman}`}>
                <b>{sound}</b>
                <span>
                  <span className="block font-thai text-xl leading-loose" lang="th">{word.thai}</span>
                  <b>{word.roman}</b> · {word.en}
                </span>
                <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
                <span className="col-span-3 text-muted">{hint}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2 className="font-bold">Listen for a puff of air</h2>
          <p><b>g, dt, bp</b> start like the k in ski, t in stop and p in spin. Compare <b>kh, th, ph</b> in kite, top and pan. Here th is not the sound in thin, and ph is not f.</p>
          <p className="mt-2"><b>j</b> is close to ch with less air, not the voiced j in jar. Final k, t and p stop without a burst of air.</p>
        </section>
        <section>
          <h2 className="font-bold">Polite endings</h2>
          <p>Feminine: <span lang="th" className="font-thai">ค่ะ</span> (khâ) for statements, <span lang="th" className="font-thai">คะ</span> (khá) for questions. Masculine: <span lang="th" className="font-thai">ครับ</span> (khráp) for both.</p>
        </section>
      </div>
    </details>
  );
}

function Section({
  title,
  subtitle,
  onPractice,
  children,
}: {
  title: string;
  subtitle: string;
  onPractice: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold">{title}</h2>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
        <button
          onClick={onPractice}
          className="btn-3d rounded-xl border-brand-dark bg-brand px-4 py-2 text-sm font-extrabold text-on-accent"
        >
          Practice
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">{children}</div>
    </section>
  );
}

function LetterCard({ l }: { l: Letter }) {
  const { muted } = useAudioMode();
  return (
    <button
      disabled={muted}
      onClick={() => speakThai(l.exampleThai)}
      className="flex items-center gap-3 rounded-2xl border-2 border-line bg-surface px-3 py-2 text-left enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:border-dashed"
    >
      <span className="font-thai shrink-0 text-3xl font-bold leading-relaxed">{l.char}</span>
      <div className="min-w-0">
        <p className="text-sm font-extrabold">{l.sound}</p>
        <p className="text-xs text-muted">{l.hint}</p>
        <p className="text-xs text-muted">
          <span lang="th" className="font-thai text-base leading-loose text-ink">{l.exampleThai}</span>{" "}
          {l.exampleRoman} · {l.exampleEn}{muted && <span aria-hidden="true"> 🔇</span>}
        </p>
      </div>
    </button>
  );
}
