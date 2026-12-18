"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import { dueWordIds, useProgress } from "@/lib/progress";
import { UNITS } from "@/data/curriculum";
import { useAudioMode } from "@/components/AudioMode";
import { reviewSelection } from "@/lib/exercises";

export default function Learn() {
  const { state, hydrated } = useProgress();
  const router = useRouter();
  const { muted } = useAudioMode();

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  // Guard: send unplaced/unnamed users back to onboarding.
  useEffect(() => {
    if (hydrated && (!state.name || !state.placed)) router.replace("/");
  }, [hydrated, state.name, state.placed, router]);

  if (!hydrated || !state.placed) return null;

  const units = UNITS;
  const completed = new Set(state.completedLessons);


  // Daily goal progress
  const goalPct = Math.min(100, Math.round((state.todayXp / state.dailyGoal) * 100));

  const { available, deferred } = reviewSelection(dueWordIds(state.srs, now), state.srs, now, muted);
  const dueCount = available.length;
  const recommended = units.find(unit => unit.level === state.recommendedLevel);

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-5">
        {/* daily goal */}
        <div className="mb-6 rounded-2xl border border-line bg-surface p-4">
          <div className="mb-2 flex items-center justify-between text-sm font-bold">
            <span>🎯 Daily goal</span>
            <span className="text-muted">
              {state.todayXp}/{state.dailyGoal} XP
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${goalPct}%` }} />
          </div>
        </div>

        {recommended && <a className="mb-4 block text-sm font-bold underline" href={"#" + recommended.id}>
          Placement suggestion: {recommended.title} (Level {recommended.level})
        </a>}
        {deferred > 0 && <Link className="mb-4 block text-sm text-muted underline" href="/review">
          Listening deferred: {deferred}
        </Link>}
        {/* spaced repetition: surface due reviews */}
        {dueCount > 0 && (
          <Link
            href="/review"
            className="btn-3d mb-6 flex items-center justify-between rounded-2xl border-brand-dark bg-brand px-4 py-3 text-on-accent"
          >
            <span className="flex items-center gap-2 font-extrabold">🔁 Review</span>
            <span className="rounded-full bg-on-accent/10 px-3 py-0.5 text-sm font-bold">
              {dueCount} item{dueCount > 1 ? "s" : ""} due
            </span>
          </Link>
        )}

        {units.map((unit) => (
          <section key={unit.id} id={unit.id} className="mb-8 scroll-mt-20">
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-lg text-2xl"
                style={{ backgroundColor: unit.color }}
              >
                {unit.lessons[0]?.emoji}
              </span>
              <div>
                <p className="text-xs font-semibold uppercase text-muted">Level {unit.level}</p>
                <h2 className="text-lg font-extrabold text-ink">{unit.title}</h2>
              </div>
            </div>

            {/* lesson nodes, gently zig-zagged */}
            <div className="flex flex-col items-center gap-4">
              {unit.lessons.map((lesson, i) => {
                const isDone = completed.has(lesson.id);
                const offset = ["translate-x-0", "translate-x-16", "-translate-x-16"][i % 3];
                return (
                  <div key={lesson.id} className={offset}>
                    <LessonNode
                      href={`/lesson/${lesson.id}`}
                      emoji={lesson.emoji}
                      done={isDone}
                      color={unit.color}
                      label={lesson.title}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <p className="pb-4 text-center text-sm text-muted">
          All lessons are available. Your current level is {state.level}.
        </p>
      </main>

      <BottomNav />
    </div>
  );
}

function LessonNode({
  href,
  emoji,
  done,
  color,
  label,
}: {
  href: string;
  emoji: string;
  done: boolean;
  color: string;
  label: string;
}) {
  const ring = done ? "var(--accent)" : color;
  const content = (
    <div className="flex flex-col items-center gap-1">
      <div
        className="btn-3d flex h-20 w-20 items-center justify-center rounded-full text-4xl shadow-sm"
        style={{
          backgroundColor: "var(--surface)",
          border: `5px solid ${ring}`,
          borderBottomWidth: 8,
        }}
      >
        {done ? "⭐" : emoji}
      </div>
      <span className="text-xs font-bold text-muted">{label}</span>
    </div>
  );
  return (
    <Link href={href} aria-label={label}>
      {content}
    </Link>
  );
}
