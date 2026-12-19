"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import MarketChat from "@/components/MarketChat";
import { useProgress } from "@/lib/progress";
import { createScenario, type Mode, type Scenario } from "@/lib/marketScenario";

export default function Conversations() {
  const { state, hydrated } = useProgress();
  const router = useRouter();
  const [mission, setMission] = useState<Scenario | null>(null);
  const [mode, setMode] = useState<Mode>("Guided");
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (hydrated && (!state.name || !state.placed)) router.replace("/");
  }, [hydrated, state.name, state.placed, router]);

  if (!hydrated || !state.name || !state.placed) return null;
  const start = () => {
    setMission(createScenario(state.gender, mode, mission?.base));
    setRound(r => r + 1);
  };
  const scarf = mode === "Bargaining";
  if (mission) return <MarketChat key={round} mission={mission} replay={start} exit={() => setMission(null)} />;

  return <div className="flex min-h-dvh flex-col">
    <TopBar />
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
      <h1 className="text-2xl font-extrabold">Conversations</h1>
      <h2 className="mt-6 mb-3 text-lg font-bold">At the market</h2>
      <div className="mb-4 grid grid-cols-3 rounded-xl bg-elevated p-1">
        {(["Guided","Challenge","Bargaining"] as const).map(m =>
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}
            className={"rounded-lg py-3 text-sm font-bold " + (mode === m ? "bg-brand text-on-accent" : "text-muted")}>{m}</button>)}
      </div>
      <section className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center gap-4">
          <span aria-hidden className="rounded-xl bg-brand-soft p-3 text-4xl">{scarf ? "🧣" : "🧺"}</span>
          <div>
            <h3 className="text-xl font-extrabold">{scarf ? "A scarf at a souvenir stall" : "Buying fruit"}</h3>
            <p className="text-sm text-muted">{mode === "Guided" ? "Beginner · Guided mode · 2–4 min" : "Challenge · 3–5 min"}</p>
          </div>
        </div>
        <p className="my-4">{scarf ? "Ask for a small discount, then decide whether to buy." : mode === "Challenge" ?
          "Ask the price and adapt when the seller changes the plan." : "Order fruit, check the price, decide on a bag and pay the seller."}</p>
        {scarf && <aside className="mb-4 rounded-lg bg-brand-soft p-3 text-sm leading-relaxed">
          <strong>Real Thai · When to bargain</strong>
          <p>At a souvenir stall without fixed prices, ask politely once. Accept a refusal. Skip bargaining at food stalls, supermarkets and shops with fixed prices.</p>
        </aside>}
        <button className="btn-3d w-full rounded-xl border-brand-dark bg-brand py-3 font-bold text-on-accent" onClick={start}>Start conversation</button>
      </section>
    </main>
    <BottomNav />
  </div>;
}
