"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import LessonRunner from "@/components/LessonRunner";
import { useAudioMode, MuteNotice } from "@/components/AudioMode";
import { reviewSelection } from "@/lib/exercises";
import { WORD_BY_ID } from "@/data/words";
import { REVIEW_BUILDERS, type Builder } from "@/data/builders";
import { dueWordIds, useProgress } from "@/lib/progress";
import { Word } from "@/lib/types";

const MAX_REVIEW = 12;

export default function ReviewPage() {
  const { state, hydrated } = useProgress();
  const router = useRouter();
  const { muted } = useAudioMode();

  // Snapshot the due list once, *after* hydration, so it reflects saved progress
  // and doesn't shift as SRS updates mid-session.
  const [review, setReview] = useState<{ words: Word[]; builders: Builder[]; at: number; deferred: number } | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!state.name || !state.placed) {
      router.replace("/");
      return;
    }
    if (!review || (!muted && review.deferred && !review.words.length && !review.builders.length)) {
      const at = Date.now();
      const { available: due, deferred } = reviewSelection(dueWordIds(state.srs, at), state.srs, at, muted);
      const builders = due.flatMap(id => REVIEW_BUILDERS.filter(task => task.id === id)).slice(0, 2);
      const words = due.map(id => WORD_BY_ID[id]).filter(Boolean).slice(0, MAX_REVIEW - builders.length);
      setReview({ words, builders, at, deferred });
    }
  }, [hydrated, state.name, state.placed, state.srs, review, router, muted]);

  if (!hydrated || !review) return null;

  if (!review.words.length && !review.builders.length) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="text-7xl">✅</span>
        <h1 className="text-2xl font-extrabold">{review.deferred ? "Listening still due" : "Nothing to review yet"}</h1>
        <MuteNotice />
        {!review.deferred && <p className="text-muted">Finish a few lessons and come back — words you learn are scheduled for spaced review.</p>}
        <Link href="/learn" className="btn-3d rounded-2xl border-brand-dark bg-brand px-6 py-3 font-extrabold text-on-accent">
          Back to map
        </Link>
      </main>
    );
  }

  // Review goes straight to practice — no teach phase for words you've already met.
  return <LessonRunner words={review.words} reviewBuilders={review.builders} reviewAt={review.at} title="Spaced review" teach={false} />;
}
